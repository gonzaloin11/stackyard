import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  setItemPinned: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ setItemPinned: mocks.setItemPinned }));

import { toggleItemPin } from "@/actions/pins";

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
