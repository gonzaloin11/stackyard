import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemDeleteMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findFirst: mocks.itemFindFirst, deleteMany: mocks.itemDeleteMany } },
}));

import { deleteItem } from "@/lib/db/items";

describe("deleteItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemFindFirst.mockResolvedValue({ fileKey: null });
  });

  it("reads the file key and deletes the item, both by id and owner", async () => {
    mocks.itemDeleteMany.mockResolvedValue({ count: 1 });

    await deleteItem("user_1", "item_1");

    expect(mocks.itemFindFirst).toHaveBeenCalledWith({ where: { id: "item_1", userId: "user_1" }, select: { fileKey: true } });
    expect(mocks.itemDeleteMany).toHaveBeenCalledTimes(1);
    expect(mocks.itemDeleteMany).toHaveBeenCalledWith({ where: { id: "item_1", userId: "user_1" } });
  });

  it("returns the deleted item's file key, or null for an item without a file", async () => {
    mocks.itemDeleteMany.mockResolvedValue({ count: 1 });
    mocks.itemFindFirst.mockResolvedValueOnce({ fileKey: "user_1/abc-report.pdf" });

    await expect(deleteItem("user_1", "item_1")).resolves.toEqual({ fileKey: "user_1/abc-report.pdf" });
    await expect(deleteItem("user_1", "item_2")).resolves.toEqual({ fileKey: null });
  });

  it("returns null without deleting when the item is missing or another user's", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    await expect(deleteItem("user_1", "item_2")).resolves.toBeNull();
    expect(mocks.itemDeleteMany).not.toHaveBeenCalled();
  });

  it("returns null when another request deleted the item first", async () => {
    mocks.itemDeleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteItem("user_1", "item_1")).resolves.toBeNull();
  });

  it("lets database errors reach the caller", async () => {
    mocks.itemDeleteMany.mockRejectedValue(new Error("connection lost"));

    await expect(deleteItem("user_1", "item_1")).rejects.toThrow("connection lost");
  });
});
