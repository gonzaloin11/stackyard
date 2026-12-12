import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getItemDetail: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ getItemDetail: mocks.getItemDetail }));

import { GET } from "@/app/api/items/[id]/route";

const SESSION = { user: { id: "user_1" } };
const ITEM = { id: "item_1", title: "Clean merged branches", updatedAt: new Date("2026-12-10T10:00:00Z") };

function get(id: string) {
  return GET(new Request(`http://localhost/api/items/${id}`), { params: Promise.resolve({ id }) });
}

describe("GET /api/items/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("returns the signed-in user's item", async () => {
    mocks.getItemDetail.mockResolvedValue(ITEM);

    const response = await get("item_1");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { ...ITEM, updatedAt: "2026-12-10T10:00:00.000Z" },
      error: null,
    });
    expect(mocks.getItemDetail).toHaveBeenCalledWith("user_1", "item_1");
  });

  it("answers 401 without a session and never queries", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await get("item_1");

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Unauthorized" });
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
  });

  it("answers 401 when the session has no user id", async () => {
    mocks.auth.mockResolvedValue({ user: {} });

    const response = await get("item_1");

    expect(response.status).toBe(401);
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
  });

  it("answers 404 when the item doesn't exist or belongs to someone else", async () => {
    mocks.getItemDetail.mockResolvedValue(null);

    const response = await get("item_2");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Item not found" });
  });

  it.each([
    ["contains characters no cuid has", "item%3B%20drop"],
    ["is too long", "a".repeat(65)],
  ])("answers 404 without querying when the id %s", async (_case, id) => {
    const response = await get(id);

    expect(response.status).toBe(404);
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
  });

  it("answers 500 and logs when the query fails", async () => {
    mocks.getItemDetail.mockRejectedValue(new Error("connection lost"));

    const response = await get("item_1");

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ success: false, data: null, error: "Couldn't load the item" });
    expect(console.error).toHaveBeenCalledWith("Loading item failed", expect.any(Error));
  });
});
