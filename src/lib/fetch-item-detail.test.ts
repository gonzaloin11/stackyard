import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchItemDetail } from "@/lib/fetch-item-detail";

const ITEM_JSON = {
  id: "item_1",
  title: "Clean merged branches",
  description: null,
  type: "command",
  tags: ["git"],
  content: "git fetch --prune",
  url: null,
  fileName: null,
  language: "bash",
  isFavorite: false,
  isPinned: true,
  collections: [{ id: "col_1", name: "CLI Essentials" }],
  lastUsedAt: "2026-12-11T10:00:00.000Z",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-10T10:00:00.000Z",
};

const LOAD_FAILED = "Couldn't load this item. Try again.";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("fetchItemDetail", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("requests the item by its encoded id", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: ITEM_JSON, error: null }));

    await fetchItemDetail("item/1", new AbortController().signal);

    expect(fetchMock).toHaveBeenCalledWith("/api/items/item%2F1", expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it("returns the loaded item with dates parsed", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: ITEM_JSON, error: null }));

    const state = await fetchItemDetail("item_1", new AbortController().signal);

    expect(state).toEqual({
      status: "loaded",
      item: {
        ...ITEM_JSON,
        lastUsedAt: new Date("2026-12-11T10:00:00.000Z"),
        createdAt: new Date("2026-12-01T10:00:00.000Z"),
        updatedAt: new Date("2026-12-10T10:00:00.000Z"),
      },
    });
  });

  it("keeps a null lastUsedAt", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { ...ITEM_JSON, lastUsedAt: null }, error: null }));

    const state = await fetchItemDetail("item_1", new AbortController().signal);

    expect(state?.status === "loaded" && state.item.lastUsedAt).toBeNull();
  });

  it.each([
    [401, "Your session has ended. Sign in again."],
    [404, "This item no longer exists."],
    [500, LOAD_FAILED],
  ])("maps a %i answer to an error message", async (status, message) => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, data: null, error: "x" }, status));

    expect(await fetchItemDetail("item_1", new AbortController().signal)).toEqual({ status: "error", message });
  });

  it("treats a 200 without data as a failure", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, data: null, error: "x" }));

    expect(await fetchItemDetail("item_1", new AbortController().signal)).toEqual({ status: "error", message: LOAD_FAILED });
  });

  it("returns an error when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await fetchItemDetail("item_1", new AbortController().signal)).toEqual({ status: "error", message: LOAD_FAILED });
  });

  it("returns null once the caller aborts", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException("Aborted", "AbortError"));
    });

    expect(await fetchItemDetail("item_1", controller.signal)).toBeNull();
  });
});
