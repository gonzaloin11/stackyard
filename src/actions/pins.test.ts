import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  setItemPinned: vi.fn(),
  // Allows every call unless a test refuses one
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 1, reset: 0 }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ setItemPinned: mocks.setItemPinned }));
// The real rateLimitMessage; only the check is mocked
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { toggleItemPin } from "@/actions/pins";
import { rateLimitMessage } from "@/lib/rate-limit";

const SESSION = { user: { id: "user_1" } };
const ITEM_ID = "clx0000000000000000000001";
const NOT_FOUND = "This item no longer exists.";

describe("toggleItemPin action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.setItemPinned.mockResolvedValue(true);
  });

  it("sets the given value for the signed-in user", async () => {
    const result = await toggleItemPin(ITEM_ID, true);

    expect(result).toEqual({ success: true, data: { id: ITEM_ID, isPinned: true }, error: null, notFound: false });
    expect(mocks.setItemPinned).toHaveBeenCalledWith("user_1", ITEM_ID, true);
  });

  it("can unpin an item", async () => {
    const result = await toggleItemPin(ITEM_ID, false);

    expect(result.data).toEqual({ id: ITEM_ID, isPinned: false });
    expect(mocks.setItemPinned).toHaveBeenCalledWith("user_1", ITEM_ID, false);
  });

  it("refuses a signed-out request without touching the database", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await toggleItemPin(ITEM_ID, true);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE, notFound: false });
    expect(mocks.setItemPinned).not.toHaveBeenCalled();
  });

  it("answers not found for a malformed id", async () => {
    const result = await toggleItemPin("not valid!", true);

    expect(result).toEqual({ success: false, data: null, error: NOT_FOUND, notFound: true });
    expect(mocks.setItemPinned).not.toHaveBeenCalled();
  });

  it("refuses a value that isn't a boolean", async () => {
    const result = await toggleItemPin(ITEM_ID, "true");

    expect(result).toEqual({ success: false, data: null, error: "Invalid pin value.", notFound: false });
    expect(mocks.setItemPinned).not.toHaveBeenCalled();
  });

  it("answers not found when the item is missing or another user's", async () => {
    mocks.setItemPinned.mockResolvedValue(false);

    const result = await toggleItemPin(ITEM_ID, true);

    expect(result).toEqual({ success: false, data: null, error: NOT_FOUND, notFound: true });
  });

  it("logs database errors and answers a retry message", async () => {
    mocks.setItemPinned.mockRejectedValue(new Error("connection lost"));

    const result = await toggleItemPin(ITEM_ID, true);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Couldn't update the item's pin. Try again.",
      notFound: false,
    });
    expect(console.error).toHaveBeenCalled();
  });
});

describe("toggleItemPin action with the toggles rate limit", () => {
  const REFUSED = { success: false, remaining: 0, reset: Date.now() + 10 * 60_000 };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("refuses the save without touching the database", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await toggleItemPin(ITEM_ID, true);

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), notFound: false });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("toggles", "user_1");
    expect(mocks.setItemPinned).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("checks the limit only after the input is valid", async () => {
    await toggleItemPin(ITEM_ID, "yes");

    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });
});
