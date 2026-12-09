import { CredentialsSignin } from "next-auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { signInMock, signOutMock, resendVerificationLink } = vi.hoisted(() => ({
  signInMock: vi.fn(),
  signOutMock: vi.fn(),
  resendVerificationLink: vi.fn(),
}));

vi.mock("@/auth", () => ({ signIn: signInMock, signOut: signOutMock }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/email-verification", () => ({ resendVerificationLink }));

import {
  resendVerificationEmail,
  signInWithCredentials,
  signInWithGitHub,
  signOutUser,
} from "@/actions/auth";
import { EmailNotVerified } from "@/lib/credentials";

const INITIAL_STATE = { success: false, data: null, error: null };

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
