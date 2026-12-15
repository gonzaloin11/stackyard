import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collectionFindMany: vi.fn(),
  collectionCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: { findMany: mocks.collectionFindMany },
  },
}));

import { assertOwnCollections, CollectionNotFoundError, getCollectionOptions } from "@/lib/db/collections";

describe("getCollectionOptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads only the user's collections, by name, with their item counts", async () => {
    mocks.collectionFindMany.mockResolvedValue([
      { id: "col_2", name: "Interview Prep", _count: { items: 1 } },
      { id: "col_1", name: "React Patterns", _count: { items: 4 } },
    ]);

    const options = await getCollectionOptions("user_1");

    expect(mocks.collectionFindMany).toHaveBeenCalledWith({
      where: { userId: "user_1" },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, _count: { select: { items: true } } },
    });
    expect(options).toEqual([
      { id: "col_2", name: "Interview Prep", itemCount: 1 },
      { id: "col_1", name: "React Patterns", itemCount: 4 },
    ]);
  });

  it("returns an empty list for a user with no collections", async () => {
    mocks.collectionFindMany.mockResolvedValue([]);

    expect(await getCollectionOptions("user_1")).toEqual([]);
  });

  it("lets a database error reach the caller", async () => {
    mocks.collectionFindMany.mockRejectedValue(new Error("connection lost"));

    await expect(getCollectionOptions("user_1")).rejects.toThrow("connection lost");
  });
});

describe("assertOwnCollections", () => {
  const tx = { collection: { count: mocks.collectionCount } } as unknown as Parameters<typeof assertOwnCollections>[0];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when every id is one of the user's collections", async () => {
    mocks.collectionCount.mockResolvedValue(2);

    await expect(assertOwnCollections(tx, "user_1", ["col_1", "col_2"])).resolves.toBeUndefined();
    expect(mocks.collectionCount).toHaveBeenCalledWith({ where: { id: { in: ["col_1", "col_2"] }, userId: "user_1" } });
  });

  it("throws CollectionNotFoundError when one id is another user's or unknown", async () => {
    mocks.collectionCount.mockResolvedValue(1);

    await expect(assertOwnCollections(tx, "user_1", ["col_1", "col_other"])).rejects.toBeInstanceOf(
      CollectionNotFoundError,
    );
  });

  it("skips the query for an empty list", async () => {
    await assertOwnCollections(tx, "user_1", []);

    expect(mocks.collectionCount).not.toHaveBeenCalled();
  });
});
