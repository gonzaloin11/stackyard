import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getSearchItems: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/db/items", () => ({ getSearchItems: mocks.getSearchItems }));

import { loadSearchItems } from "@/lib/search-items";

const ITEMS = [
  {
    id: "item_1",
    title: "Soft reset",
    description: null,
    type: "command",
    tags: ["git"],
    lastUsedAt: null,
    updatedAt: new Date("2026-12-10T10:00:00Z"),
    preview: "git reset --soft HEAD~1",
  },
];

describe("loadSearchItems", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns the signed-in user's search items", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1" } });
    mocks.getSearchItems.mockResolvedValue(ITEMS);

    expect(await loadSearchItems()).toEqual(ITEMS);
    expect(mocks.getSearchItems).toHaveBeenCalledWith("user_1");
  });

  it("returns an empty list without querying when signed out, instead of redirecting", async () => {
    mocks.getSession.mockResolvedValue(null);

    expect(await loadSearchItems()).toEqual([]);
    expect(mocks.getSearchItems).not.toHaveBeenCalled();
  });

  it("returns an empty list for a session without a user id", async () => {
    mocks.getSession.mockResolvedValue({ user: {} });

    expect(await loadSearchItems()).toEqual([]);
    expect(mocks.getSearchItems).not.toHaveBeenCalled();
  });

  it("resolves to null and logs when the query fails, never rejecting", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1" } });
    mocks.getSearchItems.mockRejectedValue(new Error("connection lost"));

    await expect(loadSearchItems()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalledWith("Loading the search items failed", expect.any(Error));
  });

  it("resolves to null when reading the session fails", async () => {
    mocks.getSession.mockRejectedValue(new Error("bad token"));

    await expect(loadSearchItems()).resolves.toBeNull();
  });

  it("rethrows Next's own control-flow errors instead of swallowing them", async () => {
    const bailOut = Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;replace;/sign-in;307;" });
    mocks.getSession.mockRejectedValue(bailOut);

    await expect(loadSearchItems()).rejects.toBe(bailOut);
    expect(console.error).not.toHaveBeenCalled();
  });
});
