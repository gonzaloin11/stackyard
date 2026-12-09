import { CredentialsSignin } from "next-auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInMock, signOutMock } = vi.hoisted(() => ({
  signInMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock("@/auth", () => ({ signIn: signInMock, signOut: signOutMock }));

import { signInWithCredentials, signInWithGitHub, signOutUser } from "@/actions/auth";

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
