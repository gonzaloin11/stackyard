import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { verifyEmailToken } = vi.hoisted(() => ({ verifyEmailToken: vi.fn() }));

vi.mock("@/lib/email-verification", () => ({ verifyEmailToken }));

import { GET } from "@/app/api/auth/verify-email/route";

function request(query: string) {
  return new NextRequest(`http://localhost:3000/api/auth/verify-email${query}`);
}

describe("GET /api/auth/verify-email", () => {
  beforeEach(() => {
    verifyEmailToken.mockReset();
  });

  it("verifies the token and redirects to sign-in", async () => {
    verifyEmailToken.mockResolvedValue({ status: "verified", email: "test@test.com" });

    const response = await GET(request("?token=abc"));

    expect(verifyEmailToken).toHaveBeenCalledWith("abc");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/sign-in?verified=1");
  });

  it("sends an expired link to the verify page with the email for a new link", async () => {
    verifyEmailToken.mockResolvedValue({ status: "expired", email: "test+1@test.com" });

    const response = await GET(request("?token=abc"));

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/verify-email?error=expired&email=test%2B1%40test.com",
    );
  });

  it("sends an invalid or missing token to the verify page", async () => {
    verifyEmailToken.mockResolvedValue({ status: "invalid" });

    const response = await GET(request(""));

    expect(verifyEmailToken).toHaveBeenCalledWith(null);
    expect(response.headers.get("location")).toBe("http://localhost:3000/verify-email?error=invalid");
  });

  it("redirects with a generic error when verification throws", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    verifyEmailToken.mockRejectedValue(new Error("connection refused"));

    const response = await GET(request("?token=abc"));

    expect(response.headers.get("location")).toBe("http://localhost:3000/verify-email?error=failed");
    consoleError.mockRestore();
  });
});
