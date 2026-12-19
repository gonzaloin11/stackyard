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
  deleteFilesWithPrefix: vi.fn(),
  endCustomerBilling: vi.fn(),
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
vi.mock("@/lib/r2", () => ({ deleteFilesWithPrefix: mocks.deleteFilesWithPrefix }));
vi.mock("@/lib/billing", () => ({ endCustomerBilling: mocks.endCustomerBilling }));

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
    const CREDENTIALS_USER = { email: EMAIL, password: "$2b$12$hash", stripeCustomerId: null };
    const GITHUB_USER = { email: EMAIL, password: null, stripeCustomerId: null };
    const SUBSCRIBER = { ...CREDENTIALS_USER, stripeCustomerId: "cus_1" };

    function expectFullDelete() {
      // Items before the user: Item -> ItemType is onDelete: Restrict
      expect(mocks.transaction).toHaveBeenCalledWith(["delete-tokens", "delete-items", "delete-user"]);
      expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({
        where: { identifier: { in: [EMAIL, `verify-email:${EMAIL}`, `reset-password:${EMAIL}`] } },
      });
      expect(mocks.itemDeleteMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
      expect(mocks.userDelete).toHaveBeenCalledWith({ where: { id: USER_ID } });
      // Every object under the user's prefix, after the rows are gone
      expect(mocks.deleteFilesWithPrefix).toHaveBeenCalledWith(`${USER_ID}/`);
      expect(mocks.deleteFilesWithPrefix.mock.invocationCallOrder[0]).toBeGreaterThan(
        mocks.transaction.mock.invocationCallOrder[0],
      );
    }

    it("deletes a credentials account whose password matches, in one transaction", async () => {
      mocks.userFindUnique.mockResolvedValue(CREDENTIALS_USER);
      mocks.compare.mockResolvedValue(true);

      const result = await deleteUserAccount(USER_ID, { password: "mypassword" });

      expect(result).toBe("deleted");
      expect(mocks.userFindUnique).toHaveBeenCalledWith({
        where: { id: USER_ID },
        select: { email: true, password: true, stripeCustomerId: true },
      });
      expect(mocks.compare).toHaveBeenCalledWith("mypassword", "$2b$12$hash");
      expectFullDelete();
      // No Stripe customer: nothing to cancel
      expect(mocks.endCustomerBilling).not.toHaveBeenCalled();
    });

    it("cancels a subscriber's Stripe subscriptions before deleting anything", async () => {
      mocks.userFindUnique.mockResolvedValue(SUBSCRIBER);
      mocks.compare.mockResolvedValue(true);
      mocks.endCustomerBilling.mockResolvedValue(undefined);

      expect(await deleteUserAccount(USER_ID, { password: "mypassword" })).toBe("deleted");
      expect(mocks.endCustomerBilling).toHaveBeenCalledWith("cus_1");
      expect(mocks.endCustomerBilling.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.transaction.mock.invocationCallOrder[0] ?? -1,
      );
      expectFullDelete();
    });

    it("deletes nothing and answers billing-failed when Stripe can't cancel", async () => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.userFindUnique.mockResolvedValue(SUBSCRIBER);
      mocks.compare.mockResolvedValue(true);
      mocks.endCustomerBilling.mockRejectedValue(new Error("Stripe is down"));

      expect(await deleteUserAccount(USER_ID, { password: "mypassword" })).toBe("billing-failed");
      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.deleteFilesWithPrefix).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith("Canceling the subscription before deleting the account failed", expect.any(Error));
    });

    it("never touches Stripe for a wrong password", async () => {
      mocks.userFindUnique.mockResolvedValue(SUBSCRIBER);
      mocks.compare.mockResolvedValue(false);

      expect(await deleteUserAccount(USER_ID, { password: "wrong" })).toBe("wrong-password");
      expect(mocks.endCustomerBilling).not.toHaveBeenCalled();
    });

    it("refuses a wrong password without deleting anything", async () => {
      mocks.userFindUnique.mockResolvedValue(CREDENTIALS_USER);
      mocks.compare.mockResolvedValue(false);

      expect(await deleteUserAccount(USER_ID, { password: "wrong" })).toBe("wrong-password");
      expect(mocks.transaction).not.toHaveBeenCalled();
      expect(mocks.deleteFilesWithPrefix).not.toHaveBeenCalled();
    });

    it("still reports the account deleted when removing its files fails, and logs it", async () => {
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      mocks.userFindUnique.mockResolvedValue(CREDENTIALS_USER);
      mocks.compare.mockResolvedValue(true);
      mocks.deleteFilesWithPrefix.mockRejectedValueOnce(new Error("R2 unreachable"));

      expect(await deleteUserAccount(USER_ID, { password: "mypassword" })).toBe("deleted");
      expect(console.error).toHaveBeenCalledWith("Deleting the account's files from R2 failed", expect.any(Error));
    });

    it("refuses a credentials account confirmed by email instead of password", async () => {
      mocks.userFindUnique.mockResolvedValue(CREDENTIALS_USER);

      expect(await deleteUserAccount(USER_ID, { email: EMAIL })).toBe("wrong-password");
      expect(mocks.compare).not.toHaveBeenCalled();
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("deletes a GitHub-only account when the typed email matches", async () => {
      mocks.userFindUnique.mockResolvedValue(GITHUB_USER);

      expect(await deleteUserAccount(USER_ID, { email: EMAIL })).toBe("deleted");
      expect(mocks.compare).not.toHaveBeenCalled();
      expectFullDelete();
    });

    it.each([
      ["another email", { email: "other@test.com" }],
      ["no email", {}],
      ["a password", { password: "anything" }],
    ])("refuses a GitHub-only account confirmed with %s", async (_label, confirmation) => {
      mocks.userFindUnique.mockResolvedValue(GITHUB_USER);

      expect(await deleteUserAccount(USER_ID, confirmation)).toBe("wrong-email");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("refuses the shared demo account", async () => {
      mocks.userFindUnique.mockResolvedValue({ email: "demo@devstash.io", password: "$2b$12$demo" });
      mocks.compare.mockResolvedValue(true);

      expect(await deleteUserAccount(USER_ID, { password: "12345678" })).toBe("demo");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("reports a missing user", async () => {
      mocks.userFindUnique.mockResolvedValue(null);

      expect(await deleteUserAccount(USER_ID, { password: "x" })).toBe("not-found");
      expect(mocks.transaction).not.toHaveBeenCalled();
    });
  });
});
