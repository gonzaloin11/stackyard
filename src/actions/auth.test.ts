import { CredentialsSignin } from "next-auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  signInMock,
  signOutMock,
  resendVerificationLink,
  sendPasswordResetLink,
  resetPasswordWithToken,
  redirectMock,
  afterMock,
  checkRateLimit,
  getClientIp,
} =
  vi.hoisted(() => ({
    signInMock: vi.fn(),
    signOutMock: vi.fn(),
    resendVerificationLink: vi.fn(),
    sendPasswordResetLink: vi.fn(),
    resetPasswordWithToken: vi.fn(),
    redirectMock: vi.fn(),
    afterMock: vi.fn(),
    checkRateLimit: vi.fn(),
    getClientIp: vi.fn(),
  }));

vi.mock("@/auth", () => ({ signIn: signInMock, signOut: signOutMock }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/email-verification", () => ({ resendVerificationLink }));
vi.mock("@/lib/password-reset", () => ({ sendPasswordResetLink, resetPasswordWithToken }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: afterMock,
}));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit,
  getClientIp,
}));

import {
  requestPasswordReset,
  resendVerificationEmail,
  resetPassword,
  signInWithCredentials,
  signInWithGitHub,
  signOutUser,
} from "@/actions/auth";
import { EmailNotVerified } from "@/lib/credentials";

const INITIAL_STATE = { success: false, data: null, error: null };
const IP = "203.0.113.7";
const RESET_IN_10_MIN = () => Date.now() + 10 * 60_000;
const RATE_LIMITED_IN_10_MIN = "Too many attempts. Please try again in 10 minutes.";

beforeEach(() => {
  getClientIp.mockReset().mockResolvedValue(IP);
  checkRateLimit.mockReset().mockResolvedValue({ success: true, remaining: 1, reset: 0 });
});

function blockNextCheck() {
  checkRateLimit.mockResolvedValueOnce({ success: false, remaining: 0, reset: RESET_IN_10_MIN() });
}

function form(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) formData.set(key, value);
  return formData;
}

describe("signInWithCredentials", () => {
  beforeEach(() => {
    signInMock.mockReset();
  });

  it("signs in with the parsed credentials and a safe redirect", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    signInMock.mockRejectedValue(redirect);

    const result = signInWithCredentials(
      INITIAL_STATE,
      form({ email: " Demo@DevStash.io ", password: "secret", callbackUrl: "/dashboard?x=1" }),
    );

    await expect(result).rejects.toBe(redirect);
    expect(signInMock).toHaveBeenCalledWith("credentials", {
      email: "demo@devstash.io",
      password: "secret",
      redirectTo: "/dashboard?x=1",
    });
  });

  it("replaces an external callbackUrl with the dashboard", async () => {
    signInMock.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await signInWithCredentials(
      INITIAL_STATE,
      form({ email: "a@b.co", password: "x", callbackUrl: "https://evil.com" }),
    ).catch(() => undefined);

    expect(signInMock).toHaveBeenCalledWith("credentials", expect.objectContaining({ redirectTo: "/dashboard" }));
  });

  it("returns a generic error for invalid input without calling signIn", async () => {
    const result = await signInWithCredentials(INITIAL_STATE, form({ email: "not-an-email", password: "" }));

    expect(result).toEqual({ success: false, data: null, error: "Invalid email or password" });
    expect(signInMock).not.toHaveBeenCalled();
    expect(checkRateLimit).not.toHaveBeenCalled();
  });

  it("limits attempts by IP and normalized email", async () => {
    signInMock.mockRejectedValue(new CredentialsSignin());

    await signInWithCredentials(INITIAL_STATE, form({ email: " A@B.co ", password: "x" }));

    expect(checkRateLimit).toHaveBeenCalledWith("signIn", IP, "a@b.co");
  });

  it("returns the rate-limit message without checking the password when over the limit", async () => {
    blockNextCheck();

    const result = await signInWithCredentials(INITIAL_STATE, form({ email: "a@b.co", password: "x" }));

    expect(result).toEqual({ success: false, data: null, error: RATE_LIMITED_IN_10_MIN });
    expect(signInMock).not.toHaveBeenCalled();
  });

  it("returns the same generic error when the credentials are rejected", async () => {
    signInMock.mockRejectedValue(new CredentialsSignin());

    const result = await signInWithCredentials(INITIAL_STATE, form({ email: "a@b.co", password: "wrong" }));

    expect(result.error).toBe("Invalid email or password");
  });

  it("tells the user to verify and returns the email when the account is unverified", async () => {
    signInMock.mockRejectedValue(new EmailNotVerified());

    const result = await signInWithCredentials(INITIAL_STATE, form({ email: " A@B.co ", password: "right" }));

    expect(result).toEqual({
      success: false,
      data: { unverifiedEmail: "a@b.co" },
      error: "Verify your email before signing in. Check your inbox for the link.",
    });
  });

  it("returns a retry message for other Auth.js errors", async () => {
    const error = new CredentialsSignin();
    Object.defineProperty(error, "type", { value: "CallbackRouteError" });
    signInMock.mockRejectedValue(error);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const result = await signInWithCredentials(INITIAL_STATE, form({ email: "a@b.co", password: "x" }));

    expect(result.error).toBe("Sign-in failed. Try again.");
  });

  it("returns a retry message if signIn resolves without redirecting", async () => {
    signInMock.mockResolvedValue(undefined);

    const result = await signInWithCredentials(INITIAL_STATE, form({ email: "a@b.co", password: "x" }));

    expect(result.error).toBe("Sign-in failed. Try again.");
  });
});

describe("resendVerificationEmail", () => {
  beforeEach(() => {
    resendVerificationLink.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends nothing when email verification is turned off", async () => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "false");

    const result = await resendVerificationEmail(INITIAL_STATE, form({ email: "a@b.co" }));

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Email verification is turned off. Sign in instead.",
    });
    expect(resendVerificationLink).not.toHaveBeenCalled();
  });

  it("requests a new link for the normalized email and reports success", async () => {
    const result = await resendVerificationEmail(INITIAL_STATE, form({ email: " Test@Test.com " }));

    expect(resendVerificationLink).toHaveBeenCalledWith("test@test.com");
    expect(result).toEqual({ success: true, data: null, error: null });
    expect(checkRateLimit).toHaveBeenCalledWith("resendVerification", IP, "test@test.com");
  });

  it("returns the rate-limit message without sending when over the limit", async () => {
    blockNextCheck();

    const result = await resendVerificationEmail(INITIAL_STATE, form({ email: "a@b.co" }));

    expect(result).toEqual({ success: false, data: null, error: RATE_LIMITED_IN_10_MIN });
    expect(resendVerificationLink).not.toHaveBeenCalled();
  });

  it("rejects an invalid email without looking anything up", async () => {
    const result = await resendVerificationEmail(INITIAL_STATE, form({ email: "nope" }));

    expect(result.success).toBe(false);
    expect(result.error).toBe("Enter a valid email address");
    expect(resendVerificationLink).not.toHaveBeenCalled();
  });

  it("returns a retry message when the lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    resendVerificationLink.mockRejectedValue(new Error("db down"));

    const result = await resendVerificationEmail(INITIAL_STATE, form({ email: "a@b.co" }));

    expect(result).toEqual({ success: false, data: null, error: "Couldn't send the email. Try again." });
  });
});

describe("signInWithGitHub", () => {
  it("starts the GitHub flow with a safe redirect", async () => {
    signInMock.mockReset().mockResolvedValue(undefined);

    await signInWithGitHub(form({ callbackUrl: "//evil.com" }));

    expect(signInMock).toHaveBeenCalledWith("github", { redirectTo: "/dashboard" });
  });
});

describe("signOutUser", () => {
  it("signs out and returns to the sign-in page", async () => {
    await signOutUser();

    expect(signOutMock).toHaveBeenCalledWith({ redirectTo: "/sign-in" });
  });
});

describe("requestPasswordReset", () => {
  // Runs the work requestPasswordReset handed to after()
  async function runAfter() {
    await afterMock.mock.calls[0][0]();
  }

  beforeEach(() => {
    sendPasswordResetLink.mockReset().mockResolvedValue(undefined);
    afterMock.mockReset();
  });

  it("answers before looking anything up, then requests a link for the normalized email", async () => {
    const result = await requestPasswordReset(INITIAL_STATE, form({ email: " Test@Test.com " }));

    expect(result).toEqual({ success: true, data: null, error: null });
    expect(sendPasswordResetLink).not.toHaveBeenCalled();
    await runAfter();
    expect(sendPasswordResetLink).toHaveBeenCalledWith("test@test.com");
  });

  it("limits requests by IP only, so the answer doesn't depend on the email", async () => {
    await requestPasswordReset(INITIAL_STATE, form({ email: "a@b.co" }));

    expect(checkRateLimit).toHaveBeenCalledWith("forgotPassword", IP);
  });

  it("returns the rate-limit message without scheduling anything when over the limit", async () => {
    blockNextCheck();

    const result = await requestPasswordReset(INITIAL_STATE, form({ email: "a@b.co" }));

    expect(result).toEqual({ success: false, data: null, error: RATE_LIMITED_IN_10_MIN });
    expect(afterMock).not.toHaveBeenCalled();
  });

  it("works whether email verification is on or off", async () => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "false");
    try {
      const result = await requestPasswordReset(INITIAL_STATE, form({ email: "a@b.co" }));

      expect(result.success).toBe(true);
      expect(afterMock).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("rejects an invalid email without scheduling anything", async () => {
    const result = await requestPasswordReset(INITIAL_STATE, form({ email: "nope" }));

    expect(result).toEqual({ success: false, data: null, error: "Enter a valid email address" });
    expect(afterMock).not.toHaveBeenCalled();
  });

  it("still answers success when the lookup fails, and logs the error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    sendPasswordResetLink.mockRejectedValue(new Error("db down"));

    const result = await requestPasswordReset(INITIAL_STATE, form({ email: "a@b.co" }));
    await runAfter();

    expect(result.success).toBe(true);
    expect(consoleError).toHaveBeenCalledWith("Requesting a password reset failed", expect.any(Error));
    consoleError.mockRestore();
  });
});

describe("resetPassword", () => {
  const TOKEN = "a".repeat(43);
  const validForm = () => form({ token: TOKEN, password: "newpassword1", confirmPassword: "newpassword1" });

  beforeEach(() => {
    resetPasswordWithToken.mockReset();
    redirectMock.mockReset();
  });

  it("resets the password and redirects to sign-in with a notice", async () => {
    resetPasswordWithToken.mockResolvedValue({ status: "reset" });

    await resetPassword(INITIAL_STATE, validForm());

    expect(resetPasswordWithToken).toHaveBeenCalledWith(TOKEN, "newpassword1");
    expect(redirectMock).toHaveBeenCalledWith("/sign-in?reset=1");
    expect(checkRateLimit).toHaveBeenCalledWith("resetPassword", IP);
  });

  it("returns the rate-limit message without touching the token when over the limit", async () => {
    blockNextCheck();

    const result = await resetPassword(INITIAL_STATE, validForm());

    expect(result).toEqual({ success: false, data: null, error: RATE_LIMITED_IN_10_MIN });
    expect(resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it("returns the first validation error without touching the token", async () => {
    const result = await resetPassword(
      INITIAL_STATE,
      form({ token: TOKEN, password: "newpassword1", confirmPassword: "other-password" }),
    );

    expect(result).toEqual({ success: false, data: null, error: "Passwords do not match" });
    expect(resetPasswordWithToken).not.toHaveBeenCalled();
  });

  it.each([
    ["expired", "This reset link has expired."],
    ["invalid", "This reset link is invalid or was already used."],
  ])("points to a new link when the token is %s", async (status, error) => {
    resetPasswordWithToken.mockResolvedValue({ status });

    const result = await resetPassword(INITIAL_STATE, validForm());

    expect(result).toEqual({ success: false, data: { needsNewLink: true }, error });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("returns a retry message when the update fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    resetPasswordWithToken.mockRejectedValue(new Error("db down"));

    const result = await resetPassword(INITIAL_STATE, validForm());

    expect(result).toEqual({ success: false, data: null, error: "Couldn't reset your password. Try again." });
  });
});
