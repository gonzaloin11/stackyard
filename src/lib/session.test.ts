import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  io: vi.fn(),
  // Throws like Next's redirect, so nothing after it runs
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("next/cache", () => ({ io: mocks.io }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { getSession, getSignedInUserId, requireSessionUserId, signInPath } from "@/lib/session";

describe("getSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.io.mockResolvedValue(undefined);
  });

  it("waits for io() before calling auth()", async () => {
    let releaseIo!: () => void;
    mocks.io.mockReturnValue(new Promise<void>((resolve) => (releaseIo = resolve)));
    mocks.auth.mockResolvedValue(null);

    const pending = getSession();
    await Promise.resolve();
    expect(mocks.io).toHaveBeenCalledTimes(1);
    expect(mocks.auth).not.toHaveBeenCalled();

    releaseIo();
    await pending;
    expect(mocks.auth).toHaveBeenCalledTimes(1);
  });

  it("returns the session when signed in", async () => {
    const session = { user: { id: "user_1", email: "a@test.com" }, expires: "2027-01-01T00:00:00.000Z" };
    mocks.auth.mockResolvedValue(session);

    await expect(getSession()).resolves.toBe(session);
  });

  it("returns null when signed out", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(getSession()).resolves.toBeNull();
  });

  it("does not call auth() when io() rejects", async () => {
    mocks.io.mockRejectedValue(new Error("prerender aborted"));

    await expect(getSession()).rejects.toThrow("prerender aborted");
    expect(mocks.auth).not.toHaveBeenCalled();
  });
});

describe("getSignedInUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the session user's id without waiting for io()", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user_1" }, expires: "2027-01-01T00:00:00.000Z" });

    await expect(getSignedInUserId()).resolves.toBe("user_1");
    expect(mocks.io).not.toHaveBeenCalled();
  });

  it("returns null when signed out or the session has no user id", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    await expect(getSignedInUserId()).resolves.toBeNull();

    mocks.auth.mockResolvedValueOnce({ user: {}, expires: "2027-01-01T00:00:00.000Z" });
    await expect(getSignedInUserId()).resolves.toBeNull();
  });
});

describe("signInPath", () => {
  it("encodes the page to come back to", () => {
    expect(signInPath("/profile")).toBe("/sign-in?callbackUrl=%2Fprofile");
    expect(signInPath("/items/snippets")).toBe("/sign-in?callbackUrl=%2Fitems%2Fsnippets");
  });
});

describe("requireSessionUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.io.mockResolvedValue(undefined);
  });

  it("returns the signed-in user's id", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user_1" }, expires: "2027-01-01T00:00:00.000Z" });

    await expect(requireSessionUserId("/profile")).resolves.toBe("user_1");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects a signed-out request to sign-in with the page to come back to", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(requireSessionUserId("/settings")).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in?callbackUrl=%2Fsettings");
  });

  it("redirects a session without a user id", async () => {
    mocks.auth.mockResolvedValue({ user: {}, expires: "2027-01-01T00:00:00.000Z" });

    await expect(requireSessionUserId("/upgrade")).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith("/sign-in?callbackUrl=%2Fupgrade");
  });
});
