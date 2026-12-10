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
  sendVerificationEmail: vi.fn(),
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
vi.mock("@/lib/email", () => ({ sendVerificationEmail: mocks.sendVerificationEmail }));

import {
  createVerificationToken,
  issueResendVerificationToken,
  resendVerificationLink,
  sendVerificationLink,
  verifyEmailToken,
} from "@/lib/email-verification";

const NOW = new Date("2026-12-09T12:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const TOKEN = "a".repeat(43);
const TOKEN_HASH = createHash("sha256").update(TOKEN).digest("hex");
const IDENTIFIER = "verify-email:test@test.com";

describe("email verification", () => {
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
    mocks.tokenCreate.mockResolvedValue({});
    mocks.tokenDeleteMany.mockResolvedValue({ count: 1 });
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("createVerificationToken", () => {
    it("replaces earlier tokens and stores only a hash that expires in 24 hours", async () => {
      const token = await createVerificationToken("test@test.com");

      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { identifier: IDENTIFIER } });
      const { data } = mocks.tokenCreate.mock.calls[0][0];
      expect(data).toEqual({
        identifier: IDENTIFIER,
        token: createHash("sha256").update(token).digest("hex"),
        expires: new Date(NOW.getTime() + DAY_MS),
      });
      expect(data.token).not.toBe(token);
      expect(mocks.transaction).toHaveBeenCalledOnce();
    });

    it("returns a different token each time", async () => {
      expect(await createVerificationToken("a@b.co")).not.toBe(await createVerificationToken("a@b.co"));
    });
  });

  describe("verifyEmailToken", () => {
    const validRecord = { identifier: IDENTIFIER, token: TOKEN_HASH, expires: new Date(NOW.getTime() + 1000) };

    it("verifies the user and deletes the token", async () => {
      mocks.tokenFindUnique.mockResolvedValue(validRecord);

      const result = await verifyEmailToken(TOKEN);

      expect(result).toEqual({ status: "verified", email: "test@test.com" });
      expect(mocks.tokenFindUnique).toHaveBeenCalledWith({ where: { token: TOKEN_HASH } });
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { token: TOKEN_HASH } });
      expect(mocks.userUpdateMany).toHaveBeenCalledWith({
        where: { email: "test@test.com" },
        data: { emailVerified: NOW },
      });
    });

    it("reports an expired token with its email and deletes it without verifying", async () => {
      mocks.tokenFindUnique.mockResolvedValue({ ...validRecord, expires: new Date(NOW.getTime() - 1) });

      expect(await verifyEmailToken(TOKEN)).toEqual({ status: "expired", email: "test@test.com" });
      expect(mocks.tokenDeleteMany).toHaveBeenCalled();
      expect(mocks.userUpdateMany).not.toHaveBeenCalled();
    });

    it("rejects a token another request already used", async () => {
      mocks.tokenFindUnique.mockResolvedValue(validRecord);
      mocks.tokenDeleteMany.mockResolvedValue({ count: 0 });

      expect(await verifyEmailToken(TOKEN)).toEqual({ status: "invalid" });
      expect(mocks.userUpdateMany).not.toHaveBeenCalled();
    });

    it("rejects an unknown token", async () => {
      mocks.tokenFindUnique.mockResolvedValue(null);

      expect(await verifyEmailToken(TOKEN)).toEqual({ status: "invalid" });
      expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
    });

    it("rejects a token of another kind", async () => {
      mocks.tokenFindUnique.mockResolvedValue({ ...validRecord, identifier: "reset-password:test@test.com" });

      expect(await verifyEmailToken(TOKEN)).toEqual({ status: "invalid" });
      expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
    });

    it("rejects the token when its user no longer exists", async () => {
      mocks.tokenFindUnique.mockResolvedValue(validRecord);
      mocks.userUpdateMany.mockResolvedValue({ count: 0 });

      expect(await verifyEmailToken(TOKEN)).toEqual({ status: "invalid" });
    });

    it("rejects malformed input without querying the database", async () => {
      for (const input of [null, undefined, "", "short", `${TOKEN}x`, "a".repeat(42) + "!"]) {
        expect(await verifyEmailToken(input)).toEqual({ status: "invalid" });
      }
      expect(mocks.tokenFindUnique).not.toHaveBeenCalled();
    });
  });

  describe("sendVerificationLink", () => {
    it("emails a link to the verify route with the raw token", async () => {
      expect(await sendVerificationLink("test@test.com")).toBe(true);

      const [to, url] = mocks.sendVerificationEmail.mock.calls[0];
      expect(to).toBe("test@test.com");
      expect(url).toMatch(/^http:\/\/localhost:3000\/api\/auth\/verify-email\?token=[A-Za-z0-9_-]{43}$/);
    });

    it("returns false and logs when the email fails", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.sendVerificationEmail.mockRejectedValue(new Error("Resend down"));

      expect(await sendVerificationLink("test@test.com")).toBe(false);
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it("returns false and logs when the token can't be stored", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.transaction.mockRejectedValue(new Error("db down"));

      expect(await sendVerificationLink("test@test.com")).toBe(false);
      expect(mocks.sendVerificationEmail).not.toHaveBeenCalled();
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it("ignores the resend cooldown, so registration always gets its first link", async () => {
      await sendVerificationLink("test@test.com");

      expect(mocks.tokenFindFirst).not.toHaveBeenCalled();
      expect(mocks.sendVerificationEmail).toHaveBeenCalledOnce();
    });
  });

  describe("issueResendVerificationToken", () => {
    it("checks the cooldown, replaces earlier tokens and stores a hash in one serializable transaction", async () => {
      mocks.tokenFindFirst.mockResolvedValue(null);

      const token = await issueResendVerificationToken("test@test.com");

      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
      expect(mocks.tokenFindFirst).toHaveBeenCalledWith({
        where: { identifier: IDENTIFIER },
        select: { expires: true },
        orderBy: { expires: "desc" },
      });
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { identifier: IDENTIFIER } });
      expect(mocks.tokenCreate.mock.calls[0][0].data).toEqual({
        identifier: IDENTIFIER,
        token: createHash("sha256").update(token!).digest("hex"),
        expires: new Date(NOW.getTime() + DAY_MS),
      });
    });

    it("returns null without writing within a minute of the last link", async () => {
      mocks.tokenFindFirst.mockResolvedValue({ expires: new Date(NOW.getTime() + DAY_MS - 30_000) });

      expect(await issueResendVerificationToken("test@test.com")).toBeNull();
      expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
      expect(mocks.tokenCreate).not.toHaveBeenCalled();
    });
  });

  describe("resendVerificationLink", () => {
    it("sends a new link to an unverified credentials user", async () => {
      mocks.userFindUnique.mockResolvedValue({ password: "hash", emailVerified: null });
      mocks.tokenFindFirst.mockResolvedValue(null);

      await resendVerificationLink("test@test.com");

      expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
      const [to, url] = mocks.sendVerificationEmail.mock.calls[0];
      expect(to).toBe("test@test.com");
      expect(url).toMatch(/^http:\/\/localhost:3000\/api\/auth\/verify-email\?token=[A-Za-z0-9_-]{43}$/);
    });

    it("sends nothing and throws when Postgres aborts a racing transaction", async () => {
      const conflict = new Error("Transaction failed due to a write conflict or a deadlock");
      mocks.userFindUnique.mockResolvedValue({ password: "hash", emailVerified: null });
      mocks.transaction.mockRejectedValue(conflict);

      await expect(resendVerificationLink("test@test.com")).rejects.toBe(conflict);
      expect(mocks.sendVerificationEmail).not.toHaveBeenCalled();
    });

    it("logs a failed send without throwing", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.userFindUnique.mockResolvedValue({ password: "hash", emailVerified: null });
      mocks.tokenFindFirst.mockResolvedValue(null);
      mocks.sendVerificationEmail.mockRejectedValue(new Error("Resend down"));

      await expect(resendVerificationLink("test@test.com")).resolves.toBeUndefined();
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it("sends again once the cooldown has passed", async () => {
      mocks.userFindUnique.mockResolvedValue({ password: "hash", emailVerified: null });
      // Created 61 seconds ago
      mocks.tokenFindFirst.mockResolvedValue({ expires: new Date(NOW.getTime() + DAY_MS - 61_000) });

      await resendVerificationLink("test@test.com");

      expect(mocks.sendVerificationEmail).toHaveBeenCalledOnce();
    });

    it("sends nothing within a minute of the last link", async () => {
      mocks.userFindUnique.mockResolvedValue({ password: "hash", emailVerified: null });
      // Created 30 seconds ago
      mocks.tokenFindFirst.mockResolvedValue({ expires: new Date(NOW.getTime() + DAY_MS - 30_000) });

      await resendVerificationLink("test@test.com");

      expect(mocks.sendVerificationEmail).not.toHaveBeenCalled();
    });

    it.each([
      ["an unknown email", null],
      ["an OAuth-only user", { password: null, emailVerified: null }],
      ["an already verified user", { password: "hash", emailVerified: NOW }],
    ])("sends nothing for %s", async (_label, user) => {
      mocks.userFindUnique.mockResolvedValue(user);

      await resendVerificationLink("test@test.com");

      expect(mocks.sendVerificationEmail).not.toHaveBeenCalled();
      expect(mocks.tokenCreate).not.toHaveBeenCalled();
    });
  });
});
