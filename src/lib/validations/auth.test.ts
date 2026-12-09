import { describe, expect, it } from "vitest";
import { registerSchema, resetPasswordSchema, signInSchema } from "@/lib/validations/auth";

const validRegistration = {
  name: "Test",
  email: "test@test.com",
  password: "password123",
  confirmPassword: "password123",
};

function firstError(input: unknown) {
  const result = registerSchema.safeParse(input);
  return result.success ? null : result.error.issues[0]?.message;
}

describe("registerSchema", () => {
  it("accepts valid input", () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });

  it("trims and lowercases the email before validating it", () => {
    const result = registerSchema.parse({ ...validRegistration, email: "  Test@Test.COM " });
    expect(result.email).toBe("test@test.com");
  });

  it("trims the name", () => {
    expect(registerSchema.parse({ ...validRegistration, name: "  Ana  " }).name).toBe("Ana");
  });

  it("rejects mismatched passwords on confirmPassword", () => {
    const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: "password124" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      message: "Passwords do not match",
      path: ["confirmPassword"],
    });
  });

  it("rejects a password shorter than 8 characters", () => {
    expect(firstError({ ...validRegistration, password: "short12", confirmPassword: "short12" })).toBe(
      "Password must be at least 8 characters",
    );
  });

  it("rejects a password longer than bcrypt's 72-byte limit", () => {
    const long = "a".repeat(73);
    expect(firstError({ ...validRegistration, password: long, confirmPassword: long })).toBe(
      "Password must be at most 72 characters",
    );
  });

  it("rejects an invalid email", () => {
    expect(firstError({ ...validRegistration, email: "nope" })).toBe("Invalid email address");
  });

  it("rejects a blank name", () => {
    expect(firstError({ ...validRegistration, name: "   " })).toBe("Name is required");
  });

  it("rejects missing fields", () => {
    expect(registerSchema.safeParse({ email: "test@test.com" }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("normalizes the email", () => {
    const result = signInSchema.parse({ email: " Test@Test.com ", password: "x" });
    expect(result.email).toBe("test@test.com");
  });

  it("does not enforce the registration minimum, so old passwords still work", () => {
    expect(signInSchema.safeParse({ email: "test@test.com", password: "x" }).success).toBe(true);
  });

  it("rejects an empty password", () => {
    expect(signInSchema.safeParse({ email: "test@test.com", password: "" }).success).toBe(false);
  });

  it("rejects non-string credentials", () => {
    expect(signInSchema.safeParse({ email: ["a@b.co"], password: 123 }).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("accepts matching passwords of a valid length", () => {
    expect(resetPasswordSchema.safeParse({ password: "password123", confirmPassword: "password123" }).success).toBe(
      true,
    );
  });

  it("rejects mismatched passwords on confirmPassword", () => {
    const result = resetPasswordSchema.safeParse({ password: "password123", confirmPassword: "password124" });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ["confirmPassword"], message: "Passwords do not match" });
  });

  it("applies the registration length rules", () => {
    expect(resetPasswordSchema.safeParse({ password: "short", confirmPassword: "short" }).error?.issues[0]?.message).toBe(
      "Password must be at least 8 characters",
    );
    const long = "a".repeat(73);
    expect(resetPasswordSchema.safeParse({ password: long, confirmPassword: long }).success).toBe(false);
  });
});
