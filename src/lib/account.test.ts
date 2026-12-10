import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdate: vi.fn(),
  userDelete: vi.fn(),
  itemDeleteMany: vi.fn(),
  tokenDeleteMany: vi.fn(),
  compare: vi.fn(),
  hashPassword: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    user: { findUnique: mocks.userFindUnique, update: mocks.userUpdate, delete: mocks.userDelete },
    item: { deleteMany: mocks.itemDeleteMany },
    verificationToken: { deleteMany: mocks.tokenDeleteMany },
  },
}));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare } }));
vi.mock("@/lib/password", () => ({ hashPassword: mocks.hashPassword }));
vi.mock("@/lib/email", () => ({}));

import { changeUserPassword, deleteUserAccount } from "@/lib/account";

const USER_ID = "user_1";
const EMAIL = "test@test.com";

describe("account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Array transactions run their operations
    mocks.transaction.mockImplementation((operations: unknown[]) => Promise.all(operations));
    // Named sentinels, so tests can check which operations run in the transaction, in what order
    mocks.userUpdate.mockReturnValue("update-user");
    mocks.userDelete.mockReturnValue("delete-user");
    mocks.itemDeleteMany.mockReturnValue("delete-items");
    mocks.tokenDeleteMany.mockReturnValue("delete-tokens");
    mocks.hashPassword.mockResolvedValue("$2b$12$newhash");
  });

  describe("changeUserPassword", () => {
    it("updates the hash and clears pending reset links when the current password matches", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: EMAIL, password: "$2b$12$oldhash" });
      mocks.compare.mockResolvedValue(true);

      const result = await changeUserPassword(USER_ID, "oldpassword", "newpassword");

      expect(result).toBe("changed");
      expect(mocks.userFindUnique).toHaveBeenCalledWith({
        where: { id: USER_ID },
        select: { email: true, password: true },
      });
      expect(mocks.compare).toHaveBeenCalledWith("oldpassword", "$2b$12$oldhash");
      expect(mocks.hashPassword).toHaveBeenCalledWith("newpassword");
      expect(mocks.userUpdate).toHaveBeenCalledWith({
        where: { id: USER_ID },
        data: { password: "$2b$12$newhash" },
      });
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { identifier: `reset-password:${EMAIL}` } });
      expect(mocks.transaction).toHaveBeenCalledWith(["update-user", "delete-tokens"]);
    });

    it("refuses a wrong current password without writing", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: EMAIL, password: "$2b$12$oldhash" });
      mocks.compare.mockResolvedValue(false);

      expect(await changeUserPassword(USER_ID, "wrong", "newpassword")).toBe("wrong-password");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("refuses GitHub-only accounts, which have no password", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: EMAIL, password: null });

      expect(await changeUserPassword(USER_ID, "x", "newpassword")).toBe("no-password");
      expect(mocks.compare).not.toHaveBeenCalled();
    });

    it("refuses the shared demo account", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: "demo@devstash.io", password: "$2b$12$demo" });

      expect(await changeUserPassword(USER_ID, "x", "newpassword")).toBe("demo");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("reports a missing user", async () => {
      mocks.userFindUnique.mockResolvedValue(null);

      expect(await changeUserPassword(USER_ID, "x", "newpassword")).toBe("not-found");
    });
  });

  describe("deleteUserAccount", () => {
    it("deletes the user's tokens, items and user row in one transaction", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: EMAIL });

      const result = await deleteUserAccount(USER_ID);

      expect(result).toBe("deleted");
      // Items before the user: Item -> ItemType is onDelete: Restrict
      expect(mocks.transaction).toHaveBeenCalledWith(["delete-tokens", "delete-items", "delete-user"]);
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({
        where: { identifier: { in: [EMAIL, `verify-email:${EMAIL}`, `reset-password:${EMAIL}`] } },
      });
      expect(mocks.itemDeleteMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
      expect(mocks.userDelete).toHaveBeenCalledWith({ where: { id: USER_ID } });
    });

    it("refuses the shared demo account", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: "demo@devstash.io" });

      expect(await deleteUserAccount(USER_ID)).toBe("demo");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("reports a missing user", async () => {
      mocks.userFindUnique.mockResolvedValue(null);

      expect(await deleteUserAccount(USER_ID)).toBe("not-found");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });
  });
});
