import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  compare: vi.fn(),
  hash: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.findUnique } } }));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare, hash: mocks.hash } }));

import { authorizeCredentials, EmailNotVerified } from "@/lib/credentials";

const storedUser = {
  id: "user_1",
  email: "test@test.com",
  name: "Test",
  image: null,
  password: "$2b$12$hash",
  emailVerified: new Date("2026-12-09T00:00:00Z"),
};

const DUMMY_HASH = "$2b$12$dummy";

describe("authorizeCredentials", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.hash.mockResolvedValue(DUMMY_HASH);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the user without the password hash when the password matches", async () => {
    mocks.findUnique.mockResolvedValue(storedUser);
    mocks.compare.mockResolvedValue(true);

    const result = await authorizeCredentials({ email: "test@test.com", password: "password123" });

    expect(result).toEqual({ id: "user_1", email: "test@test.com", name: "Test", image: null });
    expect(mocks.compare).toHaveBeenCalledWith("password123", "$2b$12$hash");
  });

  it("looks the user up by the normalized email", async () => {
    mocks.findUnique.mockResolvedValue(null);

    await authorizeCredentials({ email: " Test@Test.com ", password: "password123" });

    expect(mocks.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: "test@test.com" } }),
    );
  });

  it("throws EmailNotVerified when the password matches but the email is unverified", async () => {
    mocks.findUnique.mockResolvedValue({ ...storedUser, emailVerified: null });
    mocks.compare.mockResolvedValue(true);

    const result = authorizeCredentials({ email: "test@test.com", password: "password123" });

    await expect(result).rejects.toBeInstanceOf(EmailNotVerified);
    await expect(result).rejects.toMatchObject({ code: "email_not_verified" });
  });

  it("lets an unverified user sign in when email verification is turned off", async () => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "false");
    mocks.findUnique.mockResolvedValue({ ...storedUser, emailVerified: null });
    mocks.compare.mockResolvedValue(true);

    const result = await authorizeCredentials({ email: "test@test.com", password: "password123" });

    expect(result).toEqual({ id: "user_1", email: "test@test.com", name: "Test", image: null });
  });

  it("returns the generic null for a wrong password even when the email is unverified", async () => {
    mocks.findUnique.mockResolvedValue({ ...storedUser, emailVerified: null });
    mocks.compare.mockResolvedValue(false);

    expect(await authorizeCredentials({ email: "test@test.com", password: "wrong" })).toBeNull();
  });

  it("returns null when the password is wrong", async () => {
    mocks.findUnique.mockResolvedValue(storedUser);
    mocks.compare.mockResolvedValue(false);

    expect(await authorizeCredentials({ email: "test@test.com", password: "wrong" })).toBeNull();
  });

  it("returns null when no user has that email, after comparing against the dummy hash", async () => {
    mocks.findUnique.mockResolvedValue(null);

    expect(await authorizeCredentials({ email: "nobody@test.com", password: "x" })).toBeNull();
    expect(mocks.compare).toHaveBeenCalledWith("x", DUMMY_HASH);
  });

  it("returns null for an OAuth-only user with no password, after comparing against the dummy hash", async () => {
    mocks.findUnique.mockResolvedValue({ ...storedUser, password: null });

    expect(await authorizeCredentials({ email: "test@test.com", password: "x" })).toBeNull();
    expect(mocks.compare).toHaveBeenCalledWith("x", DUMMY_HASH);
  });

  it("returns null even if the dummy hash happens to match", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.compare.mockResolvedValue(true);

    expect(await authorizeCredentials({ email: "nobody@test.com", password: "x" })).toBeNull();
  });

  it("returns null without querying the database when the input is invalid", async () => {
    expect(await authorizeCredentials({ email: "nope", password: "x" })).toBeNull();
    expect(await authorizeCredentials(undefined)).toBeNull();
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.compare).not.toHaveBeenCalled();
  });
});
