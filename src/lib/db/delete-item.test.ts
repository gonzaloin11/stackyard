import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemDeleteMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { deleteMany: mocks.itemDeleteMany } },
}));

import { deleteItem } from "@/lib/db/items";

describe("deleteItem", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deletes the item by id and owner in one query", async () => {
    mocks.itemDeleteMany.mockResolvedValue({ count: 1 });

    await deleteItem("user_1", "item_1");

    expect(mocks.itemDeleteMany).toHaveBeenCalledTimes(1);
    expect(mocks.itemDeleteMany).toHaveBeenCalledWith({ where: { id: "item_1", userId: "user_1" } });
  });

  it("returns true when the item was deleted", async () => {
    mocks.itemDeleteMany.mockResolvedValue({ count: 1 });

    await expect(deleteItem("user_1", "item_1")).resolves.toBe(true);
  });

  it("returns false when the item is missing or another user's", async () => {
    mocks.itemDeleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteItem("user_1", "item_2")).resolves.toBe(false);
  });

  it("lets database errors reach the caller", async () => {
    mocks.itemDeleteMany.mockRejectedValue(new Error("connection lost"));

    await expect(deleteItem("user_1", "item_1")).rejects.toThrow("connection lost");
  });
});
