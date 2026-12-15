import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collectionFindMany: vi.fn(),
  collectionFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: { findMany: mocks.collectionFindMany, findFirst: mocks.collectionFindFirst },
  },
}));

import { getCollection, getCollections, getRecentCollections } from "@/lib/db/collections";

function joinRows(...typeNames: string[]) {
  return typeNames.map((name) => ({ item: { itemType: { name } } }));
}

const REACT_ROW = {
  id: "col_1",
  name: "React Patterns",
  description: "Hooks",
  isFavorite: true,
  _count: { items: 4 },
  items: joinRows("note", "snippet", "snippet", "image"),
};

describe("getCollections", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries every collection of the user, newest edit first, with no limit", async () => {
    mocks.collectionFindMany.mockResolvedValue([]);

    await getCollections("user_1");

    const args = mocks.collectionFindMany.mock.calls[0]?.[0];
    expect(args).toMatchObject({
      where: { userId: "user_1" },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
    expect(args).not.toHaveProperty("take");
  });

  it("returns summaries with the item count and types ranked by use", async () => {
    mocks.collectionFindMany.mockResolvedValue([REACT_ROW]);

    expect(await getCollections("user_1")).toEqual([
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

    const [collection] = await getCollections("user_1");

    expect(collection?.types).toEqual(["link"]);
  });

  it("lets a database error through", async () => {
    mocks.collectionFindMany.mockRejectedValue(new Error("connection lost"));

    await expect(getCollections("user_1")).rejects.toThrow("connection lost");
  });
});

describe("getRecentCollections", () => {
  beforeEach(() => vi.clearAllMocks());

  it("takes the 6 newest collections of the user by default", async () => {
    mocks.collectionFindMany.mockResolvedValue([REACT_ROW]);

    const collections = await getRecentCollections("user_recent");

    expect(mocks.collectionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_recent" }, take: 6 }),
    );
    expect(collections[0]?.itemCount).toBe(4);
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
