import { beforeEach, describe, expect, it, vi } from "vitest";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  setItemFavorite: vi.fn(),
  setCollectionFavorite: vi.fn(),
  // Allows every call unless a test refuses one
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 1, reset: 0 }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ setItemFavorite: mocks.setItemFavorite }));
vi.mock("@/lib/db/collections", () => ({ setCollectionFavorite: mocks.setCollectionFavorite }));
// The real rateLimitMessage; only the check is mocked
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { toggleCollectionFavorite, toggleItemFavorite } from "@/actions/favorites";
import { rateLimitMessage } from "@/lib/rate-limit";

const SESSION = { user: { id: "user_1" } };
const ROW_ID = "clx0000000000000000000001";

const cases = [
  {
    name: "toggleItemFavorite",
    toggle: toggleItemFavorite,
    query: mocks.setItemFavorite,
    notFound: "This item no longer exists.",
    saveError: "Couldn't update the item's favorite. Try again.",
  },
  {
    name: "toggleCollectionFavorite",
    toggle: toggleCollectionFavorite,
    query: mocks.setCollectionFavorite,
    notFound: "This collection no longer exists.",
    saveError: "Couldn't update the collection's favorite. Try again.",
  },
];

describe.each(cases)("$name action", ({ toggle, query, notFound, saveError }) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    query.mockResolvedValue(true);
  });

  it("sets the given value for the signed-in user", async () => {
    const result = await toggle(ROW_ID, true);

    expect(result).toEqual({ success: true, data: { id: ROW_ID, isFavorite: true }, error: null, notFound: false });
    expect(query).toHaveBeenCalledWith("user_1", ROW_ID, true);
  });

  it("can turn a favorite off", async () => {
    const result = await toggle(ROW_ID, false);

    expect(result.data).toEqual({ id: ROW_ID, isFavorite: false });
    expect(query).toHaveBeenCalledWith("user_1", ROW_ID, false);
  });

  it("refuses a signed-out request without touching the database", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await toggle(ROW_ID, true);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE, notFound: false });
    expect(query).not.toHaveBeenCalled();
  });

  it("answers not found for a malformed id", async () => {
    const result = await toggle("not valid!", true);

    expect(result).toEqual({ success: false, data: null, error: notFound, notFound: true });
    expect(query).not.toHaveBeenCalled();
  });

  it("refuses a value that isn't a boolean", async () => {
    const result = await toggle(ROW_ID, "true");

    expect(result).toEqual({ success: false, data: null, error: "Invalid favorite value.", notFound: false });
    expect(query).not.toHaveBeenCalled();
  });

  it("answers not found when the row is missing or another user's", async () => {
    query.mockResolvedValue(false);

    const result = await toggle(ROW_ID, true);

    expect(result).toEqual({ success: false, data: null, error: notFound, notFound: true });
  });

  it("logs database errors and answers a retry message", async () => {
    query.mockRejectedValue(new Error("connection lost"));

    const result = await toggle(ROW_ID, true);

    expect(result).toEqual({ success: false, data: null, error: saveError, notFound: false });
    expect(console.error).toHaveBeenCalled();
  });
});

describe.each(cases)("$name action with the toggles rate limit", ({ toggle, query }) => {
  const REFUSED = { success: false, remaining: 0, reset: Date.now() + 10 * 60_000 };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("refuses the save without touching the database", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await toggle(ROW_ID, true);

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), notFound: false });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("toggles", "user_1");
    expect(query).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("checks the limit only after the input is valid", async () => {
    await toggle(ROW_ID, "yes");

    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });
});
