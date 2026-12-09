import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/password";

describe("hashPassword", () => {
  it("returns a bcrypt hash with cost 12 that matches the password", async () => {
    const hash = await hashPassword("password123");

    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(await bcrypt.compare("password123", hash)).toBe(true);
  });
});
