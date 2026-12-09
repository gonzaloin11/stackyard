import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/validations/auth";
import { firstFieldErrors } from "@/lib/validations/field-errors";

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
