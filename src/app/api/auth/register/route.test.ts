import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  hash: vi.fn(),
  sendVerificationLink: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: mocks.findUnique, create: mocks.create } },
}));
vi.mock("bcryptjs", () => ({ default: { hash: mocks.hash } }));
vi.mock("@/lib/email-verification", () => ({ sendVerificationLink: mocks.sendVerificationLink }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { POST } from "@/app/api/auth/register/route";

const validBody = {
  name: "Test",
  email: "Test@Test.com",
  password: "password123",
  confirmPassword: "password123",
};

function request(body: unknown) {
  return new Request("http://localhost/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findUnique.mockResolvedValue(null);
    mocks.hash.mockResolvedValue("$2b$12$hash");
    mocks.create.mockResolvedValue({ id: "user_1", name: "Test", email: "test@test.com" });
    mocks.sendVerificationLink.mockResolvedValue(true);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 2, reset: 0 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("creates the user with a hashed password, sends the verification link and returns 201", async () => {
    const response = await POST(request(validBody));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      success: true,
      data: { id: "user_1", name: "Test", email: "test@test.com", verificationRequired: true, emailSent: true },
      error: null,
    });
    expect(mocks.sendVerificationLink).toHaveBeenCalledWith("test@test.com");
    expect(mocks.hash).toHaveBeenCalledWith("password123", 12);
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { name: "Test", email: "test@test.com", password: "$2b$12$hash" },
      }),
    );
  });

  it("limits registrations by the client IP", async () => {
    await POST(request(validBody));

    expect(mocks.checkRateLimit).toHaveBeenCalledWith("register", "203.0.113.7");
  });

  it("returns 429 with Retry-After and creates nothing when over the limit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 30 * 60_000 });

    const response = await POST(request(validBody));

    expect(response.status).toBe(429);
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(29 * 60);
    expect(await response.json()).toEqual({
      success: false,
      data: null,
      error: "Too many attempts. Please try again in 30 minutes.",
    });
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("still returns 201 when the verification email fails, so the user can ask for a new one", async () => {
    mocks.sendVerificationLink.mockResolvedValue(false);

    const response = await POST(request(validBody));

    expect(response.status).toBe(201);
    expect((await response.json()).data.emailSent).toBe(false);
  });

  it("creates the user without sending a link when email verification is turned off", async () => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "false");

    const response = await POST(request(validBody));

    expect(response.status).toBe(201);
    expect((await response.json()).data).toMatchObject({ verificationRequired: false, emailSent: false });
    expect(mocks.sendVerificationLink).not.toHaveBeenCalled();
    expect(mocks.create.mock.calls[0][0].data).not.toHaveProperty("emailVerified");
  });

  it("does not send a verification link for a duplicate email", async () => {
    mocks.findUnique.mockResolvedValue({ id: "user_1" });

    await POST(request(validBody));

    expect(mocks.sendVerificationLink).not.toHaveBeenCalled();
  });

  it("never returns the password hash", async () => {
    const response = await POST(request(validBody));

    expect(JSON.stringify(await response.json())).not.toContain("$2b$");
    expect(mocks.create.mock.calls[0][0].select).not.toHaveProperty("password");
  });

  it("returns 409 when the email is already registered", async () => {
    mocks.findUnique.mockResolvedValue({ id: "user_1" });

    const response = await POST(request(validBody));

    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe("An account with this email already exists");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("returns 409 when a concurrent request wins the unique constraint", async () => {
    mocks.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "7.10.1",
      }),
    );

    const response = await POST(request(validBody));

    expect(response.status).toBe(409);
  });

  it("returns 400 with the validation message when passwords do not match", async () => {
    const response = await POST(request({ ...validBody, confirmPassword: "password124" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      success: false,
      data: null,
      error: "Passwords do not match",
    });
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("returns 400 when the body is not JSON", async () => {
    const response = await POST(request("not json"));

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Request body must be JSON");
  });

  it("returns a generic 500 without leaking the error when the database fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.findUnique.mockRejectedValue(new Error("connection refused at 10.0.0.1"));

    const response = await POST(request(validBody));

    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("Registration failed");
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
