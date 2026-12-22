import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/validations/auth";
import { firstFieldErrors, firstInvalidField } from "@/lib/validations/field-errors";

describe("firstFieldErrors", () => {
  it("keeps the first message for each field", () => {
    const result = registerSchema.safeParse({
      name: "",
      email: "nope",
      password: "short",
      confirmPassword: "short",
    });
    if (result.success) throw new Error("expected invalid input");

    expect(firstFieldErrors(result.error)).toEqual({
      name: "Name is required",
      email: "Invalid email address",
      password: "Password must be at least 8 characters",
    });
  });

  it("reports the passwords-match refine under confirmPassword", () => {
    const result = registerSchema.safeParse({
      name: "Ada",
      email: "ada@example.com",
      password: "longenough",
      confirmPassword: "different1",
    });
    if (result.success) throw new Error("expected invalid input");

    expect(firstFieldErrors(result.error)).toEqual({ confirmPassword: "Passwords do not match" });
  });
});

describe("firstInvalidField", () => {
  const names = ["currentPassword", "password", "confirmPassword"];

  it("returns the first name in screen order that has an error, not the errors' key order", () => {
    const errors = { confirmPassword: "Passwords don't match", password: "Use at least 8 characters" };
    expect(firstInvalidField(names, errors)).toBe("password");
  });

  it("skips names with no error", () => {
    expect(firstInvalidField(names, { confirmPassword: "Passwords don't match" })).toBe("confirmPassword");
  });

  it("ignores errors for names the form doesn't have", () => {
    expect(firstInvalidField(names, { email: "Invalid email" })).toBeNull();
  });

  it("returns null without errors", () => {
    expect(firstInvalidField(names, {})).toBeNull();
  });
});
