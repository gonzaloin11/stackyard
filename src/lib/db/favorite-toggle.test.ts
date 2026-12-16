import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemUpdateMany: vi.fn(),
  collectionFindFirst: vi.fn(),
  collectionUpdateMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { findFirst: mocks.itemFindFirst, updateMany: mocks.itemUpdateMany },
    collection: { findFirst: mocks.collectionFindFirst, updateMany: mocks.collectionUpdateMany },
  },
}));

import { setCollectionFavorite } from "@/lib/db/collections";
import { setItemFavorite } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T12:00:00.000Z");

// Both queries share one shape; each case runs for items and collections
const cases = [
  { name: "setItemFavorite", set: setItemFavorite, findFirst: mocks.itemFindFirst, updateMany: mocks.itemUpdateMany },
  {
    name: "setCollectionFavorite",
    set: setCollectionFavorite,
    findFirst: mocks.collectionFindFirst,
    updateMany: mocks.collectionUpdateMany,
  },
];

describe.each(cases)("$name", ({ set, findFirst, updateMany }) => {
  beforeEach(() => {
    vi.clearAllMocks();
    findFirst.mockResolvedValue({ updatedAt: UPDATED_AT });
    updateMany.mockResolvedValue({ count: 1 });
  });

  it("sets the value by id and owner, keeping the last edit time", async () => {
    await expect(set("user_1", "row_1", true)).resolves.toBe(true);

    expect(findFirst).toHaveBeenCalledWith({ where: { id: "row_1", userId: "user_1" }, select: { updatedAt: true } });
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "row_1", userId: "user_1", updatedAt: UPDATED_AT },
      data: { isFavorite: true, updatedAt: UPDATED_AT },
    });
  });

  it("writes false as given", async () => {
    await set("user_1", "row_1", false);

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { isFavorite: false, updatedAt: UPDATED_AT } }),
    );
  });

  it("returns false without writing when the row is missing or another user's", async () => {
    findFirst.mockResolvedValue(null);

    await expect(set("user_1", "row_2", true)).resolves.toBe(false);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("still saves, by id and owner, when an edit landed between the read and the write", async () => {
    updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });

    await expect(set("user_1", "row_1", true)).resolves.toBe(true);
    expect(updateMany).toHaveBeenLastCalledWith({ where: { id: "row_1", userId: "user_1" }, data: { isFavorite: true } });
  });

  it("returns false when the row was deleted before the write", async () => {
    updateMany.mockResolvedValue({ count: 0 });

    await expect(set("user_1", "row_1", true)).resolves.toBe(false);
  });

  it("lets database errors reach the caller", async () => {
    updateMany.mockRejectedValue(new Error("connection lost"));

    await expect(set("user_1", "row_1", true)).rejects.toThrow("connection lost");
  });
});
