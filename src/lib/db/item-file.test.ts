import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findFirst: mocks.itemFindFirst, count: mocks.itemCount } },
}));

import { getItemFile, isFileKeyInUse } from "@/lib/db/items";

const KEY = "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf";

describe("getItemFile", () => {
  beforeEach(() => vi.clearAllMocks());

  it("looks the item up by id and owner and returns its type and file key", async () => {
    mocks.itemFindFirst.mockResolvedValue({ fileKey: KEY, itemType: { name: "file", isSystem: true } });

    await expect(getItemFile("user_1", "item_1")).resolves.toEqual({ type: "file", fileKey: KEY });
    expect(mocks.itemFindFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "item_1", userId: "user_1" } }));
  });

  it("returns a null type for a custom type", async () => {
    mocks.itemFindFirst.mockResolvedValue({ fileKey: null, itemType: { name: "file", isSystem: false } });

    await expect(getItemFile("user_1", "item_1")).resolves.toEqual({ type: null, fileKey: null });
  });

  it("returns null when the item is missing or another user's", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    await expect(getItemFile("user_1", "item_2")).resolves.toBeNull();
  });
});

describe("isFileKeyInUse", () => {
  beforeEach(() => vi.clearAllMocks());

  it("counts the user's items pointing at the key", async () => {
    mocks.itemCount.mockResolvedValue(1);

    await expect(isFileKeyInUse("user_1", KEY)).resolves.toBe(true);
    expect(mocks.itemCount).toHaveBeenCalledWith({ where: { userId: "user_1", fileKey: KEY } });
  });

  it("returns false when no item of the user's uses it", async () => {
    mocks.itemCount.mockResolvedValue(0);

    await expect(isFileKeyInUse("user_1", KEY)).resolves.toBe(false);
  });
});
