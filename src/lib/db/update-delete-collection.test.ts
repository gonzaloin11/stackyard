import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collectionUpdateMany: vi.fn(),
  collectionDeleteMany: vi.fn(),
}));

// Only collection methods exist: a query that touched items would throw
vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: { updateMany: mocks.collectionUpdateMany, deleteMany: mocks.collectionDeleteMany },
  },
}));

import { deleteCollection, updateCollection } from "@/lib/db/collections";

describe("updateCollection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collectionUpdateMany.mockResolvedValue({ count: 1 });
  });

  it("updates the user's collection by id and user and returns its new name", async () => {
    const collection = await updateCollection("user_1", "col_1", { name: "Hooks", description: "Custom hooks" });

    expect(mocks.collectionUpdateMany).toHaveBeenCalledWith({
      where: { id: "col_1", userId: "user_1" },
      data: { name: "Hooks", description: "Custom hooks" },
    });
    expect(collection).toEqual({ id: "col_1", name: "Hooks" });
  });

  it("clears the description when it is null", async () => {
    await updateCollection("user_1", "col_1", { name: "Hooks", description: null });

    expect(mocks.collectionUpdateMany.mock.calls[0]?.[0]?.data.description).toBeNull();
  });

  it("returns null for a collection that is missing or another user's", async () => {
    mocks.collectionUpdateMany.mockResolvedValue({ count: 0 });

    expect(await updateCollection("user_1", "col_other", { name: "Hooks", description: null })).toBeNull();
  });

  it("lets the database error through", async () => {
    const error = new Error("Unique constraint failed");
    mocks.collectionUpdateMany.mockRejectedValue(error);

    await expect(updateCollection("user_1", "col_1", { name: "Hooks", description: null })).rejects.toBe(error);
  });
});

describe("deleteCollection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collectionDeleteMany.mockResolvedValue({ count: 1 });
  });

  it("deletes only the collection row, scoped by id and user", async () => {
    expect(await deleteCollection("user_1", "col_1")).toBe(true);

    expect(mocks.collectionDeleteMany).toHaveBeenCalledTimes(1);
    expect(mocks.collectionDeleteMany).toHaveBeenCalledWith({ where: { id: "col_1", userId: "user_1" } });
  });

  it("returns false for a collection that is missing or another user's", async () => {
    mocks.collectionDeleteMany.mockResolvedValue({ count: 0 });

    expect(await deleteCollection("user_1", "col_other")).toBe(false);
  });

  it("lets the database error through", async () => {
    const error = new Error("connection lost");
    mocks.collectionDeleteMany.mockRejectedValue(error);

    await expect(deleteCollection("user_1", "col_1")).rejects.toBe(error);
  });
});
