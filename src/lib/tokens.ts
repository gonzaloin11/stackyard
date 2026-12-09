import { createHash, randomBytes } from "node:crypto";

// 32 random bytes in base64url
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

// For links sent by email (verify email, reset password)
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

// Only the hash is stored, so a leaked database row can't be used as a link
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Rejects malformed input before it reaches the database
export function isWellFormedToken(token: unknown): token is string {
  return typeof token === "string" && TOKEN_PATTERN.test(token);
}
