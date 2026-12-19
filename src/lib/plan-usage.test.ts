import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getItemStats: vi.fn(),
  getCollectionStats: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/db/items", () => ({ getItemStats: mocks.getItemStats }));
vi.mock("@/lib/db/collections", () => ({ getCollectionStats: mocks.getCollectionStats }));

import { loadPlanUsage } from "@/lib/plan-usage";

describe("loadPlanUsage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("FEATURE_GATING_ENABLED", "true");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.getSession.mockResolvedValue({ user: { id: "user_1", isPro: false } });
    mocks.getItemStats.mockResolvedValue({ items: 12, favoriteItems: 3 });
    mocks.getCollectionStats.mockResolvedValue({ collections: 2, favoriteCollections: 0 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns a Free user's item and collection counts", async () => {
    expect(await loadPlanUsage()).toEqual({ hasProAccess: false, items: 12, collections: 2 });
    expect(mocks.getItemStats).toHaveBeenCalledWith("user_1");
    expect(mocks.getCollectionStats).toHaveBeenCalledWith("user_1");
  });

  it("skips the counts for a Pro user", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1", isPro: true } });

    expect(await loadPlanUsage()).toEqual({ hasProAccess: true });
    expect(mocks.getItemStats).not.toHaveBeenCalled();
  });

  it("gives everyone Pro access while gating is off", async () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", "false");

    expect(await loadPlanUsage()).toEqual({ hasProAccess: true });
    expect(mocks.getItemStats).not.toHaveBeenCalled();
  });

  it("returns null without querying when signed out, instead of redirecting", async () => {
    mocks.getSession.mockResolvedValue(null);

    expect(await loadPlanUsage()).toBeNull();
    expect(mocks.getItemStats).not.toHaveBeenCalled();
  });

  it("resolves to null and logs when a count fails, never rejecting", async () => {
    mocks.getItemStats.mockRejectedValue(new Error("connection lost"));

    await expect(loadPlanUsage()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalledWith("Loading the plan usage failed", expect.any(Error));
  });

  it("rethrows Next's own control-flow errors instead of swallowing them", async () => {
    const bailOut = Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;replace;/sign-in;307;" });
    mocks.getSession.mockRejectedValue(bailOut);

    await expect(loadPlanUsage()).rejects.toBe(bailOut);
    expect(console.error).not.toHaveBeenCalled();
  });
});
