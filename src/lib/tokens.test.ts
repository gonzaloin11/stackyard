import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateToken, hashToken, isWellFormedToken } from "@/lib/tokens";

describe("tokens", () => {
  it("generates distinct 43-character base64url tokens", () => {
    const token = generateToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken()).not.toBe(token);
  });

  it("hashes with SHA-256 hex", () => {
    expect(hashToken("abc")).toBe(createHash("sha256").update("abc").digest("hex"));
  });

  it("accepts generated tokens and rejects anything else", () => {
    expect(isWellFormedToken(generateToken())).toBe(true);
    for (const input of [null, undefined, 42, "", "short", "a".repeat(44), "a".repeat(42) + "!"]) {
      expect(isWellFormedToken(input)).toBe(false);
    }
  });
});
