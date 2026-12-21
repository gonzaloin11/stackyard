import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  rethrow: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("next/navigation", () => ({ unstable_rethrow: mocks.rethrow }));

import { loadForSession } from "@/lib/session-loader";

const FALLBACKS = { signedOut: "signed out", failed: "failed" };
const USER = { id: "user_1", isPro: true, email: "a@test.com" };

describe("loadForSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rethrow.mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns the signed-out value without loading", async () => {
    mocks.getSession.mockResolvedValue(null);
    const load = vi.fn();

    await expect(loadForSession("Loading the thing", FALLBACKS, load)).resolves.toBe("signed out");
    expect(load).not.toHaveBeenCalled();
  });

  it("treats a session without a user id as signed out", async () => {
    mocks.getSession.mockResolvedValue({ user: {}, expires: "2027-01-01T00:00:00.000Z" });
    const load = vi.fn();

    await expect(loadForSession("Loading the thing", FALLBACKS, load)).resolves.toBe("signed out");
    expect(load).not.toHaveBeenCalled();
  });

  it("passes the signed-in user to the loader and returns its result", async () => {
    mocks.getSession.mockResolvedValue({ user: USER, expires: "2027-01-01T00:00:00.000Z" });
    const load = vi.fn().mockResolvedValue("loaded");

    await expect(loadForSession("Loading the thing", FALLBACKS, load)).resolves.toBe("loaded");
    expect(load).toHaveBeenCalledWith(USER);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("logs the label and returns the failed value when loading throws", async () => {
    mocks.getSession.mockResolvedValue({ user: USER, expires: "2027-01-01T00:00:00.000Z" });
    const error = new Error("database down");

    await expect(loadForSession("Loading the thing", FALLBACKS, () => Promise.reject(error))).resolves.toBe("failed");
    expect(mocks.rethrow).toHaveBeenCalledWith(error);
    expect(console.error).toHaveBeenCalledWith("Loading the thing failed", error);
  });

  it("returns the failed value when reading the session throws", async () => {
    mocks.getSession.mockRejectedValue(new Error("cookies unavailable"));
    const load = vi.fn();

    await expect(loadForSession("Loading the thing", FALLBACKS, load)).resolves.toBe("failed");
    expect(load).not.toHaveBeenCalled();
  });

  it("rethrows Next's control-flow errors", async () => {
    const bailOut = new Error("NEXT_PRERENDER_INTERRUPTED");
    mocks.getSession.mockRejectedValue(bailOut);
    mocks.rethrow.mockImplementation((error: unknown) => {
      throw error;
    });

    await expect(loadForSession("Loading the thing", FALLBACKS, vi.fn())).rejects.toBe(bailOut);
    expect(console.error).not.toHaveBeenCalled();
  });
});
