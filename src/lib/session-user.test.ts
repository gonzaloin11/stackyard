import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ userFindUnique: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.userFindUnique } } }));

import { refreshTokenUser } from "@/lib/session-user";

describe("refreshTokenUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("keeps the token and copies isPro when its user still exists", async () => {
    const token = { sub: "user_existing", email: "a@test.com" };
    mocks.userFindUnique.mockResolvedValue({ id: "user_existing", isPro: true });

    const result = await refreshTokenUser(token);

    expect(result).toEqual({ ...token, isPro: true });
    expect(mocks.userFindUnique).toHaveBeenCalledWith({
      where: { id: "user_existing" },
      select: { id: true, isPro: true },
    });
  });

  it("overwrites a stale isPro with the stored value", async () => {
    mocks.userFindUnique.mockResolvedValue({ id: "user_downgraded", isPro: false });

    const result = await refreshTokenUser({ sub: "user_downgraded", isPro: true });

    expect(result?.isPro).toBe(false);
  });

  it("drops the token when its user was deleted", async () => {
    mocks.userFindUnique.mockResolvedValue(null);

    const result = await refreshTokenUser({ sub: "user_deleted" });

    expect(result).toBeNull();
  });

  it("keeps the token unchanged and logs when the database check fails", async () => {
    const token = { sub: "user_db_down" };
    mocks.userFindUnique.mockRejectedValue(new Error("P1001"));

    const result = await refreshTokenUser(token);

    expect(result).toBe(token);
    expect(console.error).toHaveBeenCalledWith("Session user check failed; keeping the session", expect.any(Error));
  });

  it("returns a token without a subject unchanged, without a lookup", async () => {
    const token = { email: "a@test.com" };

    const result = await refreshTokenUser(token);

    expect(result).toBe(token);
    expect(mocks.userFindUnique).not.toHaveBeenCalled();
  });
});
