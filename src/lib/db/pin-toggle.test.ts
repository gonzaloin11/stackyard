import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemUpdateMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findFirst: mocks.itemFindFirst, updateMany: mocks.itemUpdateMany } },
}));

import { setItemPinned } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T12:00:00.000Z");

describe("setItemPinned", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemFindFirst.mockResolvedValue({ updatedAt: UPDATED_AT });
    mocks.itemUpdateMany.mockResolvedValue({ count: 1 });
  });

  it("sets the pin by id and owner, keeping the last edit time", async () => {
    await expect(setItemPinned("user_1", "item_1", true)).resolves.toBe(true);

    expect(mocks.itemFindFirst).toHaveBeenCalledWith({
      where: { id: "item_1", userId: "user_1" },
      select: { updatedAt: true },
    });
    expect(mocks.itemUpdateMany).toHaveBeenCalledTimes(1);
    expect(mocks.itemUpdateMany).toHaveBeenCalledWith({
      where: { id: "item_1", userId: "user_1", updatedAt: UPDATED_AT },
      data: { isPinned: true, updatedAt: UPDATED_AT },
    });
  });

  it("writes false as given", async () => {
    await setItemPinned("user_1", "item_1", false);

    expect(mocks.itemUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { isPinned: false, updatedAt: UPDATED_AT } }),
    );
  });

  it("returns false without writing when the item is missing or another user's", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    await expect(setItemPinned("user_1", "item_2", true)).resolves.toBe(false);
    expect(mocks.itemUpdateMany).not.toHaveBeenCalled();
  });

  it("still saves, by id and owner, when an edit landed between the read and the write", async () => {
    mocks.itemUpdateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });

    await expect(setItemPinned("user_1", "item_1", true)).resolves.toBe(true);
    expect(mocks.itemUpdateMany).toHaveBeenLastCalledWith({
      where: { id: "item_1", userId: "user_1" },
      data: { isPinned: true },
    });
  });

  it("returns false when the item was deleted before the write", async () => {
    mocks.itemUpdateMany.mockResolvedValue({ count: 0 });

    await expect(setItemPinned("user_1", "item_1", true)).resolves.toBe(false);
  });

  it("lets database errors reach the caller", async () => {
    mocks.itemUpdateMany.mockRejectedValue(new Error("connection lost"));

    await expect(setItemPinned("user_1", "item_1", true)).rejects.toThrow("connection lost");
  });
});
