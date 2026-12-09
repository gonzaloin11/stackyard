import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  tokenDeleteMany: vi.fn(),
  tokenCreate: vi.fn(),
  tokenFindUnique: vi.fn(),
  tokenFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdateMany: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  hashPassword: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    verificationToken: {
      deleteMany: mocks.tokenDeleteMany,
      create: mocks.tokenCreate,
      findUnique: mocks.tokenFindUnique,
      findFirst: mocks.tokenFindFirst,
    },
    user: { findUnique: mocks.userFindUnique, updateMany: mocks.userUpdateMany },
  },
}));
vi.mock("@/lib/email", () => ({ sendPasswordResetEmail: mocks.sendPasswordResetEmail }));
vi.mock("@/lib/password", () => ({ hashPassword: mocks.hashPassword }));

import {
  checkPasswordResetToken,
  issuePasswordResetToken,
  resetPasswordWithToken,
  sendPasswordResetLink,
} from "@/lib/password-reset";

const NOW = new Date("2026-12-09T12:00:00Z");
const HOUR_MS = 60 * 60 * 1000;
const TOKEN = "a".repeat(43);
const TOKEN_HASH = createHash("sha256").update(TOKEN).digest("hex");
const EMAIL = "test@test.com";
const IDENTIFIER = `reset-password:${EMAIL}`;
const VALID_RECORD = { identifier: IDENTIFIER, token: TOKEN_HASH, expires: new Date(NOW.getTime() + 1000) };

describe("password reset", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    // An interactive transaction gets the same mocked client; an array one runs its operations
    mocks.transaction.mockImplementation((arg: unknown) =>
      typeof arg === "function"
        ? arg({ verificationToken: { findFirst: mocks.tokenFindFirst, deleteMany: mocks.tokenDeleteMany, create: mocks.tokenCreate } })
        : Promise.all(arg as unknown[]),
    );
    mocks.tokenDeleteMany.mockResolvedValue({ count: 1 });
    mocks.tokenCreate.mockResolvedValue({});
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });
    mocks.hashPassword.mockResolvedValue("$2b$12$newhash");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("issuePasswordResetToken", () => {
    it("replaces earlier reset tokens and stores only a hash that expires in 1 hour", async () => {
      mocks.tokenFindFirst.mockResolvedValue(null);

      const token = await issuePasswordResetToken(EMAIL);

      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { identifier: IDENTIFIER } });
      expect(mocks.tokenCreate.mock.calls[0][0].data).toEqual({
        identifier: IDENTIFIER,
        token: createHash("sha256").update(token!).digest("hex"),
        expires: new Date(NOW.getTime() + HOUR_MS),
      });
    });

    it("checks the cooldown and creates the token in one serializable transaction", async () => {
      mocks.tokenFindFirst.mockResolvedValue(null);

      await issuePasswordResetToken(EMAIL);

      expect(mocks.transaction).toHaveBeenCalledOnce();
      expect(mocks.transaction.mock.calls[0][1]).toEqual({ isolationLevel: "Serializable" });
      expect(mocks.tokenFindFirst).toHaveBeenCalledWith({
        where: { identifier: IDENTIFIER },
        select: { expires: true },
        orderBy: { expires: "desc" },
      });
    });

    it("returns null and creates nothing within a minute of the last link", async () => {
      // Created 30 seconds ago
      mocks.tokenFindFirst.mockResolvedValue({ expires: new Date(NOW.getTime() + HOUR_MS - 30_000) });

      expect(await issuePasswordResetToken(EMAIL)).toBeNull();
      expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
      expect(mocks.tokenCreate).not.toHaveBeenCalled();
    });
  });

  describe("sendPasswordResetLink", () => {
    it("emails a reset page link with the raw token to a credentials user", async () => {
      mocks.userFindUnique.mockResolvedValue({ password: "hash" });
      mocks.tokenFindFirst.mockResolvedValue(null);

      await sendPasswordResetLink(EMAIL);

      expect(mocks.userFindUnique).toHaveBeenCalledWith({ where: { email: EMAIL }, select: { password: true } });
      const [to, url] = mocks.sendPasswordResetEmail.mock.calls[0];
      expect(to).toBe(EMAIL);
      expect(url).toMatch(/^http:\/\/localhost:3000\/reset-password\?token=[A-Za-z0-9_-]{43}$/);
    });

    it.each([
      ["an unknown email", null],
      ["an OAuth-only user", { password: null }],
    ])("sends nothing for %s", async (_label, user) => {
      mocks.userFindUnique.mockResolvedValue(user);

      await sendPasswordResetLink(EMAIL);

      expect(mocks.sendPasswordResetEmail).not.toHaveBeenCalled();
      expect(mocks.tokenCreate).not.toHaveBeenCalled();
    });

    it("sends nothing within a minute of the last link", async () => {
      mocks.userFindUnique.mockResolvedValue({ password: "hash" });
      // Created 30 seconds ago
      mocks.tokenFindFirst.mockResolvedValue({ expires: new Date(NOW.getTime() + HOUR_MS - 30_000) });

      await sendPasswordResetLink(EMAIL);

      expect(mocks.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it("sends again once the cooldown has passed", async () => {
      mocks.userFindUnique.mockResolvedValue({ password: "hash" });
      // Created 61 seconds ago
      mocks.tokenFindFirst.mockResolvedValue({ expires: new Date(NOW.getTime() + HOUR_MS - 61_000) });

      await sendPasswordResetLink(EMAIL);

      expect(mocks.sendPasswordResetEmail).toHaveBeenCalledOnce();
    });

    it("logs instead of throwing when Postgres aborts a racing request", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.userFindUnique.mockResolvedValue({ password: "hash" });
      mocks.transaction.mockRejectedValue(new Error("could not serialize access"));

      await expect(sendPasswordResetLink(EMAIL)).resolves.toBeUndefined();
      expect(mocks.sendPasswordResetEmail).not.toHaveBeenCalled();
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it("logs a failed send instead of throwing", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.userFindUnique.mockResolvedValue({ password: "hash" });
      mocks.tokenFindFirst.mockResolvedValue(null);
      mocks.sendPasswordResetEmail.mockRejectedValue(new Error("Resend down"));

      await expect(sendPasswordResetLink(EMAIL)).resolves.toBeUndefined();
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });
  });

  describe("checkPasswordResetToken", () => {
    it("reports a valid token without deleting it", async () => {
      mocks.tokenFindUnique.mockResolvedValue(VALID_RECORD);

      expect(await checkPasswordResetToken(TOKEN)).toBe("valid");
      expect(mocks.tokenFindUnique).toHaveBeenCalledWith({
        where: { token: TOKEN_HASH },
        select: { identifier: true, token: true, expires: true },
      });
      expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
    });

    it("reports an expired token", async () => {
      mocks.tokenFindUnique.mockResolvedValue({ ...VALID_RECORD, expires: new Date(NOW.getTime() - 1) });

      expect(await checkPasswordResetToken(TOKEN)).toBe("expired");
    });

    it("rejects an email verification token", async () => {
      mocks.tokenFindUnique.mockResolvedValue({ ...VALID_RECORD, identifier: `verify-email:${EMAIL}` });

      expect(await checkPasswordResetToken(TOKEN)).toBe("invalid");
    });

    it("rejects an unknown token", async () => {
      mocks.tokenFindUnique.mockResolvedValue(null);

      expect(await checkPasswordResetToken(TOKEN)).toBe("invalid");
    });

    it("rejects malformed input without querying the database", async () => {
      for (const input of [null, undefined, ["a"], "", "short", `${TOKEN}x`]) {
        expect(await checkPasswordResetToken(input)).toBe("invalid");
      }
      expect(mocks.tokenFindUnique).not.toHaveBeenCalled();
    });
  });

  describe("resetPasswordWithToken", () => {
    it("deletes the token, then saves the new hash and verifies an unverified email", async () => {
      mocks.tokenFindUnique.mockResolvedValue(VALID_RECORD);

      expect(await resetPasswordWithToken(TOKEN, "newpassword1")).toEqual({ status: "reset" });

      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { token: TOKEN_HASH } });
      expect(mocks.hashPassword).toHaveBeenCalledWith("newpassword1");
      expect(mocks.userUpdateMany).toHaveBeenCalledWith({
        where: { email: EMAIL },
        data: { password: "$2b$12$newhash" },
      });
      expect(mocks.userUpdateMany).toHaveBeenCalledWith({
        where: { email: EMAIL, emailVerified: null },
        data: { emailVerified: NOW },
      });
      expect(mocks.tokenDeleteMany.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.userUpdateMany.mock.invocationCallOrder[0],
      );
      // Any other reset link for the account is removed with the password change
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { identifier: IDENTIFIER } });
    });

    it("rejects a token another request already used", async () => {
      mocks.tokenFindUnique.mockResolvedValue(VALID_RECORD);
      mocks.tokenDeleteMany.mockResolvedValue({ count: 0 });

      expect(await resetPasswordWithToken(TOKEN, "newpassword1")).toEqual({ status: "invalid" });
      expect(mocks.userUpdateMany).not.toHaveBeenCalled();
    });

    it("deletes an expired token without changing the password", async () => {
      mocks.tokenFindUnique.mockResolvedValue({ ...VALID_RECORD, expires: new Date(NOW.getTime() - 1) });

      expect(await resetPasswordWithToken(TOKEN, "newpassword1")).toEqual({ status: "expired" });
      expect(mocks.tokenDeleteMany).toHaveBeenCalled();
      expect(mocks.userUpdateMany).not.toHaveBeenCalled();
    });

    it("rejects an email verification token without deleting it", async () => {
      mocks.tokenFindUnique.mockResolvedValue({ ...VALID_RECORD, identifier: `verify-email:${EMAIL}` });

      expect(await resetPasswordWithToken(TOKEN, "newpassword1")).toEqual({ status: "invalid" });
      expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
    });

    it("rejects the token when its user no longer exists", async () => {
      mocks.tokenFindUnique.mockResolvedValue(VALID_RECORD);
      mocks.userUpdateMany.mockResolvedValue({ count: 0 });

      expect(await resetPasswordWithToken(TOKEN, "newpassword1")).toEqual({ status: "invalid" });
    });

    it("rejects malformed input without querying the database", async () => {
      expect(await resetPasswordWithToken("nope", "newpassword1")).toEqual({ status: "invalid" });
      expect(mocks.tokenFindUnique).not.toHaveBeenCalled();
    });
  });
});
