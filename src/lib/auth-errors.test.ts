import { describe, expect, it } from "vitest";
import { INVALID_CREDENTIALS, SIGN_IN_FAILED, signInErrorMessage } from "@/lib/auth-errors";

describe("signInErrorMessage", () => {
  it("returns null when there is no error", () => {
    expect(signInErrorMessage(undefined)).toBeNull();
    expect(signInErrorMessage("")).toBeNull();
    expect(signInErrorMessage(["CredentialsSignin"])).toBeNull();
  });

  it("maps known Auth.js error types", () => {
    expect(signInErrorMessage("CredentialsSignin")).toBe(INVALID_CREDENTIALS);
    expect(signInErrorMessage("OAuthAccountNotLinked")).toMatch(/another sign-in method/);
  });

  it("falls back to a generic message for unknown types", () => {
    expect(signInErrorMessage("Configuration")).toBe(SIGN_IN_FAILED);
    expect(signInErrorMessage("<script>")).toBe(SIGN_IN_FAILED);
  });
});
