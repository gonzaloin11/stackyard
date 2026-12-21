import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collectionFindMany: vi.fn(),
  collectionFindFirst: vi.fn(),
  collectionCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: {
      findMany: mocks.collectionFindMany,
      findFirst: mocks.collectionFindFirst,
      count: mocks.collectionCount,
    },
  },
}));

import { COLLECTION_TYPE_SAMPLE, COLLECTIONS_PER_PAGE, DASHBOARD_COLLECTIONS_LIMIT } from "@/lib/constants/pagination";
import { getCollection, getCollections, getRecentCollections } from "@/lib/db/collections";

function joinRows(...typeNames: string[]) {
  return typeNames.map((name) => ({ item: { itemType: { name } } }));
}

// The card's colors rank the newest links to system-type items, while the count stays exact
const TYPE_SAMPLE_SELECT = {
  _count: { select: { items: true } },
  items: {
    where: { item: { itemType: { isSystem: true } } },
    orderBy: { addedAt: "desc" },
    take: COLLECTION_TYPE_SAMPLE,
    select: { item: { select: { itemType: { select: { name: true } } } } },
  },
};

const REACT_ROW = {
  id: "col_1",
  name: "React Patterns",
  description: "Hooks",
  isFavorite: true,
  _count: { items: 4 },
  items: joinRows("note", "snippet", "snippet", "image"),
};

describe("getCollections", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collectionCount.mockResolvedValue(1);
  });

  it("queries one page of the user's collections, newest edit first", async () => {
    mocks.collectionFindMany.mockResolvedValue([]);

    await getCollections("user_1");

    expect(mocks.collectionCount).toHaveBeenCalledWith({ where: { userId: "user_1" } });
    expect(mocks.collectionFindMany.mock.calls[0]?.[0]).toMatchObject({
      where: { userId: "user_1" },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: 0,
      take: COLLECTIONS_PER_PAGE,
    });
  });

  it("skips the earlier pages' collections and reports the page and total", async () => {
    mocks.collectionCount.mockResolvedValue(COLLECTIONS_PER_PAGE + 1);
    mocks.collectionFindMany.mockResolvedValue([]);

    const result = await getCollections("user_1", 2);

    expect(mocks.collectionFindMany.mock.calls[0]?.[0]).toMatchObject({
      skip: COLLECTIONS_PER_PAGE,
      take: COLLECTIONS_PER_PAGE,
    });
    expect(result).toMatchObject({ page: 2, totalPages: 2, total: COLLECTIONS_PER_PAGE + 1 });
  });

  it("ranks types on the newest links only, capped at the type sample", async () => {
    mocks.collectionFindMany.mockResolvedValue([]);

    await getCollections("user_1");

    expect(COLLECTION_TYPE_SAMPLE).toBe(200);
    expect(mocks.collectionFindMany.mock.calls[0]?.[0].select).toMatchObject(TYPE_SAMPLE_SELECT);
    expect(mocks.collectionFindMany.mock.calls[0]?.[0].select.items.take).toBe(200);
  });

  it("returns summaries with the item count and types ranked by use", async () => {
    mocks.collectionFindMany.mockResolvedValue([REACT_ROW]);

    expect((await getCollections("user_1")).items).toEqual([
      {
        id: "col_1",
        name: "React Patterns",
        description: "Hooks",
        isFavorite: true,
        itemCount: 4,
        // snippet leads by count; note and image tie, so they keep the sidebar's type order
        types: ["snippet", "note", "image"],
      },
    ]);
  });

  it("ignores type names that aren't system slugs", async () => {
    mocks.collectionFindMany.mockResolvedValue([{ ...REACT_ROW, items: joinRows("recipe", "link") }]);

    const {
      items: [collection],
    } = await getCollections("user_1");

    expect(collection?.types).toEqual(["link"]);
  });

  it("lets a database error through", async () => {
    mocks.collectionFindMany.mockRejectedValue(new Error("connection lost"));

    await expect(getCollections("user_1")).rejects.toThrow("connection lost");
  });
});

describe("getRecentCollections", () => {
  beforeEach(() => vi.clearAllMocks());

  it("takes the dashboard's number of newest collections by default", async () => {
    mocks.collectionFindMany.mockResolvedValue([REACT_ROW]);

    const collections = await getRecentCollections("user_recent");

    expect(mocks.collectionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_recent" }, take: DASHBOARD_COLLECTIONS_LIMIT }),
    );
    expect(collections[0]?.itemCount).toBe(4);
  });

  it("ranks types on the newest links only, capped at the type sample", async () => {
    mocks.collectionFindMany.mockResolvedValue([]);

    await getRecentCollections("user_sample");

    expect(mocks.collectionFindMany.mock.calls[0]?.[0].select).toMatchObject(TYPE_SAMPLE_SELECT);
    expect(mocks.collectionFindMany.mock.calls[0]?.[0].select.items.take).toBe(200);
  });
});

describe("getCollection", () => {
  beforeEach(() => vi.clearAllMocks());

  it("looks the collection up by id and user", async () => {
    const row = { id: "col_1", name: "React Patterns", description: null, isFavorite: true };
    mocks.collectionFindFirst.mockResolvedValue(row);

    const collection = await getCollection("user_1", "col_1");

    expect(mocks.collectionFindFirst).toHaveBeenCalledWith({
      where: { id: "col_1", userId: "user_1" },
      select: { id: true, name: true, description: true, isFavorite: true },
    });
    expect(collection).toEqual(row);
  });

  it("returns null for a collection that is missing or another user's", async () => {
    mocks.collectionFindFirst.mockResolvedValue(null);

    expect(await getCollection("user_1", "col_other")).toBeNull();
  });
});
