import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
  collectionFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { findMany: mocks.itemFindMany },
    collection: { findMany: mocks.collectionFindMany },
  },
}));

import { FAVORITES_LIMIT } from "@/lib/constants/pagination";
import { getFavoriteCollectionList } from "@/lib/db/collections";
import { getFavoriteItems } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getFavoriteItems", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries at most FAVORITES_LIMIT of the user's favorite items, newest edit first", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getFavoriteItems("user_1");

    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_1", isFavorite: true },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        take: FAVORITES_LIMIT,
      })
    );
  });

  it("returns item summaries with the type and tag names", async () => {
    mocks.itemFindMany.mockResolvedValue([
      {
        id: "item_1",
        title: "useDebounce",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        itemType: { name: "snippet", isSystem: true },
        tags: [{ name: "react" }],
      },
    ]);

    expect(await getFavoriteItems("user_1")).toEqual([
      {
        id: "item_1",
        title: "useDebounce",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        type: "snippet",
        tags: ["react"],
      },
    ]);
  });
});

describe("getFavoriteCollectionList", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries at most FAVORITES_LIMIT of the user's favorite collections, newest edit first", async () => {
    mocks.collectionFindMany.mockResolvedValue([]);

    await getFavoriteCollectionList("user_1");

    expect(mocks.collectionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_1", isFavorite: true },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        take: FAVORITES_LIMIT,
      })
    );
  });

  it("returns each collection's name, item count and last update", async () => {
    mocks.collectionFindMany.mockResolvedValue([
      { id: "col_1", name: "React Patterns", updatedAt: UPDATED_AT, _count: { items: 4 } },
    ]);

    expect(await getFavoriteCollectionList("user_1")).toEqual([
      { id: "col_1", name: "React Patterns", updatedAt: UPDATED_AT, itemCount: 4 },
    ]);
  });
});
