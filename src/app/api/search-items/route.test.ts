import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getSearchItems: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ getSearchItems: mocks.getSearchItems }));

import { GET } from "@/app/api/search-items/route";

const SESSION = { user: { id: "user_1" } };
const ITEMS = [
  {
    id: "item_1",
    title: "Soft reset",
    description: null,
    type: "command",
    tags: ["git"],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: null,
    updatedAt: new Date("2026-12-10T10:00:00Z"),
    preview: "git reset --soft HEAD~1",
  },
];

describe("GET /api/search-items", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("returns the signed-in user's search items", async () => {
    mocks.getSearchItems.mockResolvedValue(ITEMS);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: [{ ...ITEMS[0], updatedAt: "2026-12-10T10:00:00.000Z" }],
      error: null,
    });
    expect(mocks.getSearchItems).toHaveBeenCalledWith("user_1");
  });

  it("is never cached", async () => {
    mocks.getSearchItems.mockResolvedValue(ITEMS);

    const response = await GET();

    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("answers 401 without a session and never queries", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      success: false,
      data: null,
      error: "Your session has ended. Sign in again.",
    });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.getSearchItems).not.toHaveBeenCalled();
  });

  it("answers 500 with a fixed message and logs when the query fails", async () => {
    const failure = new Error("connection lost");
    mocks.getSearchItems.mockRejectedValue(failure);

    const response = await GET();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Couldn't load your stash" });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(console.error).toHaveBeenCalledWith("Loading the search items failed", failure);
  });
});
