import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  signOut: vi.fn(),
  changeUserPassword: vi.fn(),
  deleteUserAccount: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth, signOut: mocks.signOut }));
vi.mock("@/lib/account", () => ({
  changeUserPassword: mocks.changeUserPassword,
  deleteUserAccount: mocks.deleteUserAccount,
}));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { changePassword, deleteAccount } from "@/actions/profile";

const SESSION = { user: { id: "user_1" } };
const RATE_LIMITED_IN_10_MIN = "Too many attempts. Please try again in 10 minutes.";
const VALID_FIELDS = { currentPassword: "oldpassword", password: "newpassword", confirmPassword: "newpassword" };

function form(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) formData.set(key, value);
  return formData;
}

describe("profile actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 1, reset: 0 });
  });

  function blockNextCheck() {
    mocks.checkRateLimit.mockResolvedValueOnce({ success: false, remaining: 0, reset: Date.now() + 10 * 60_000 });
  }

  describe("changePassword", () => {
    it("changes the signed-in user's password", async () => {
      mocks.changeUserPassword.mockResolvedValue("changed");

      const result = await changePassword(form(VALID_FIELDS));

      expect(result).toEqual({ success: true, data: null, error: null });
      expect(mocks.changeUserPassword).toHaveBeenCalledWith("user_1", "oldpassword", "newpassword");
      expect(mocks.checkRateLimit).toHaveBeenCalledWith("changePassword", "user_1");
    });

    it("returns the rate-limit message without checking the password when over the limit", async () => {
      blockNextCheck();

      const result = await changePassword(form(VALID_FIELDS));

      expect(result).toEqual({ success: false, data: null, error: RATE_LIMITED_IN_10_MIN });
      expect(mocks.changeUserPassword).not.toHaveBeenCalled();
    });

    it("refuses without a session", async () => {
      mocks.auth.mockResolvedValue(null);

      const result = await changePassword(form(VALID_FIELDS));

      expect(result.success).toBe(false);
      expect(result.error).toBe("Your session has ended. Sign in again.");
      expect(mocks.changeUserPassword).not.toHaveBeenCalled();
    });

    it("validates on the server", async () => {
      const result = await changePassword(form({ ...VALID_FIELDS, confirmPassword: "different1" }));

      expect(result.error).toBe("Passwords do not match");
      expect(mocks.changeUserPassword).not.toHaveBeenCalled();
    });

    it.each([
      ["wrong-password", "Current password is incorrect"],
      ["no-password", "This account signs in with GitHub and has no password to change."],
      ["demo", "The demo account is shared, so it can't be changed or deleted."],
    ])("maps %s to a message", async (status, message) => {
      mocks.changeUserPassword.mockResolvedValue(status);

      expect(await changePassword(form(VALID_FIELDS))).toEqual({ success: false, data: null, error: message });
      expect(mocks.signOut).not.toHaveBeenCalled();
    });

    it("signs out a stale session whose user is already gone", async () => {
      const redirect = new Error("NEXT_REDIRECT");
      mocks.changeUserPassword.mockResolvedValue("not-found");
      mocks.signOut.mockRejectedValue(redirect);

      await expect(changePassword(form(VALID_FIELDS))).rejects.toBe(redirect);
      expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in" });
    });

    it("answers with a generic error when the update throws", async () => {
      mocks.changeUserPassword.mockRejectedValue(new Error("db down"));

      const result = await changePassword(form(VALID_FIELDS));

      expect(result.error).toBe("Couldn't change your password. Try again.");
    });
  });

  describe("deleteAccount", () => {
    const PASSWORD_FORM = { password: "mypassword" };

    it("deletes the signed-in user, then signs out to the sign-in page", async () => {
      const redirect = new Error("NEXT_REDIRECT");
      mocks.deleteUserAccount.mockResolvedValue("deleted");
      mocks.signOut.mockRejectedValue(redirect);

      await expect(deleteAccount(form(PASSWORD_FORM))).rejects.toBe(redirect);
      expect(mocks.deleteUserAccount).toHaveBeenCalledWith("user_1", { password: "mypassword" });
      expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?deleted=1" });
      expect(mocks.checkRateLimit).toHaveBeenCalledWith("deleteAccount", "user_1");
    });

    it("returns the rate-limit message without deleting when over the limit", async () => {
      blockNextCheck();

      const result = await deleteAccount(form(PASSWORD_FORM));

      expect(result).toEqual({ success: false, data: null, error: RATE_LIMITED_IN_10_MIN });
      expect(mocks.deleteUserAccount).not.toHaveBeenCalled();
      expect(mocks.signOut).not.toHaveBeenCalled();
    });

    it("passes a typed email trimmed and lowercased", async () => {
      mocks.deleteUserAccount.mockResolvedValue("deleted");
      mocks.signOut.mockResolvedValue(undefined);

      await deleteAccount(form({ email: "  Test@Test.COM " }));

      expect(mocks.deleteUserAccount).toHaveBeenCalledWith("user_1", { email: "test@test.com" });
    });

    it("signs out a stale session whose user is already gone", async () => {
      mocks.deleteUserAccount.mockResolvedValue("not-found");
      mocks.signOut.mockResolvedValue(undefined);

      await deleteAccount(form(PASSWORD_FORM));

      expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?deleted=1" });
    });

    it("refuses without a session", async () => {
      mocks.auth.mockResolvedValue(null);

      const result = await deleteAccount(form(PASSWORD_FORM));

      expect(result.error).toBe("Your session has ended. Sign in again.");
      expect(mocks.deleteUserAccount).not.toHaveBeenCalled();
    });

    it("refuses an empty confirmation on the server", async () => {
      const result = await deleteAccount(form({ password: "", email: "  " }));

      expect(result).toEqual({ success: false, data: null, error: "Enter your password or email to confirm" });
      expect(mocks.deleteUserAccount).not.toHaveBeenCalled();
    });

    it.each([
      ["wrong-password", "Password is incorrect"],
      ["wrong-email", "That isn't your account email"],
      ["demo", "The demo account is shared, so it can't be changed or deleted."],
      [
        "billing-failed",
        "Couldn't cancel your subscription, so your account wasn't deleted. Try again, or cancel it in Manage billing first.",
      ],
    ])("maps %s to a message and stays signed in", async (status, message) => {
      mocks.deleteUserAccount.mockResolvedValue(status);

      expect(await deleteAccount(form(PASSWORD_FORM))).toEqual({ success: false, data: null, error: message });
      expect(mocks.signOut).not.toHaveBeenCalled();
    });

    it("answers with a generic error and stays signed in when deletion throws", async () => {
      mocks.deleteUserAccount.mockRejectedValue(new Error("db down"));

      const result = await deleteAccount(form(PASSWORD_FORM));

      expect(result.error).toBe("Couldn't delete your account. Try again.");
      expect(mocks.signOut).not.toHaveBeenCalled();
    });
  });
});
