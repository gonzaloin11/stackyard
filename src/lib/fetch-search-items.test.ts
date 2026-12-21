import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchSearchItems } from "@/lib/fetch-search-items";

const ITEM_JSON = {
  id: "item_1",
  title: "Soft reset",
  description: null,
  type: "command",
  tags: ["git"],
  isFavorite: false,
  isPinned: false,
  lastUsedAt: "2026-12-11T10:00:00.000Z",
  updatedAt: "2026-12-10T10:00:00.000Z",
  preview: "git reset --soft HEAD~1",
};

const LOAD_FAILED = "Couldn't load your stash. Try again.";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("fetchSearchItems", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("requests the search items with an abort signal", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: [], error: null }));

    await fetchSearchItems(new AbortController().signal);

    expect(fetchMock).toHaveBeenCalledWith("/api/search-items", expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it("returns the loaded items with dates parsed", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ success: true, data: [ITEM_JSON, { ...ITEM_JSON, id: "item_2", lastUsedAt: null }], error: null }),
    );

    const state = await fetchSearchItems(new AbortController().signal);

    expect(state).toEqual({
      status: "loaded",
      items: [
        { ...ITEM_JSON, lastUsedAt: new Date("2026-12-11T10:00:00.000Z"), updatedAt: new Date("2026-12-10T10:00:00.000Z") },
        { ...ITEM_JSON, id: "item_2", lastUsedAt: null, updatedAt: new Date("2026-12-10T10:00:00.000Z") },
      ],
    });
  });

  it.each([
    [401, "Your session has ended. Sign in again."],
    [500, LOAD_FAILED],
    [503, LOAD_FAILED],
  ])("maps a %i answer to an error message", async (status, message) => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, data: null, error: "x" }, status));

    expect(await fetchSearchItems(new AbortController().signal)).toEqual({ status: "error", message });
  });

  it("treats a 200 without data as a failure", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, data: null, error: "x" }));

    expect(await fetchSearchItems(new AbortController().signal)).toEqual({ status: "error", message: LOAD_FAILED });
  });

  it("returns an error when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await fetchSearchItems(new AbortController().signal)).toEqual({ status: "error", message: LOAD_FAILED });
  });

  it("returns an error when the request times out after 10 seconds", async () => {
    const timeout = new AbortController();
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeout.signal);
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new DOMException("Timed out", "TimeoutError")));
        }),
    );

    const pending = fetchSearchItems(new AbortController().signal);
    timeout.abort();

    expect(await pending).toEqual({ status: "error", message: LOAD_FAILED });
    expect(timeoutSpy).toHaveBeenCalledWith(10_000);
  });

  it("returns null once the caller aborts", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException("Aborted", "AbortError"));
    });

    expect(await fetchSearchItems(controller.signal)).toBeNull();
  });
});
