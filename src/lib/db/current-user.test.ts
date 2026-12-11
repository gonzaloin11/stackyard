import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  userFindUnique: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.userFindUnique } } }));

import { getCurrentUserId } from "@/lib/db/users";

describe("getCurrentUserId", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the signed-in user's id from the session", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user_1", email: "a@test.com" } });

    await expect(getCurrentUserId()).resolves.toBe("user_1");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects to sign-in when signed out", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(getCurrentUserId()).rejects.toThrow("NEXT_REDIRECT /sign-in");
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in");
  });

  it("redirects to sign-in when the session has no user id", async () => {
    mocks.auth.mockResolvedValue({ user: { email: "a@test.com" } });

    await expect(getCurrentUserId()).rejects.toThrow("NEXT_REDIRECT /sign-in");
  });

  it("never falls back to the demo user", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.userFindUnique.mockResolvedValue({ id: "demo_user" });

    await expect(getCurrentUserId()).rejects.toThrow();
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });
});
