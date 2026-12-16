import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
  itemCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany, count: mocks.itemCount } },
}));

import { ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { getFileItems } from "@/lib/db/items";

const CREATED_AT = new Date("2026-12-01T09:00:00Z");
const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getFileItems", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemCount.mockResolvedValue(1);
  });

  it("queries one page of the user's file items, pinned first, then newest edit, with the file's name and size", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getFileItems("user_1");

    const where = { userId: "user_1", itemType: { name: "file", isSystem: true } };
    expect(mocks.itemCount).toHaveBeenCalledWith({ where });
    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }, { id: "asc" }],
        skip: 0,
        take: ITEMS_PER_PAGE,
        select: expect.objectContaining({ fileName: true, fileSize: true, createdAt: true }),
      })
    );
  });

  it("shows the last page for a page past the end", async () => {
    mocks.itemCount.mockResolvedValue(ITEMS_PER_PAGE + 1);
    mocks.itemFindMany.mockResolvedValue([]);

    const result = await getFileItems("user_1", 5);

    expect(mocks.itemFindMany).toHaveBeenCalledWith(expect.objectContaining({ skip: ITEMS_PER_PAGE }));
    expect(result).toMatchObject({ page: 2, totalPages: 2 });
  });

  it("returns summaries with the file's name, size and upload date", async () => {
    mocks.itemFindMany.mockResolvedValue([
      {
        id: "item_1",
        title: "Q4 report",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        createdAt: CREATED_AT,
        fileName: "report.pdf",
        fileSize: 2048,
        itemType: { name: "file", isSystem: true },
        tags: [{ name: "finance" }],
      },
    ]);

    const { items } = await getFileItems("user_1");

    expect(items).toEqual([
      {
        id: "item_1",
        title: "Q4 report",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        createdAt: CREATED_AT,
        fileName: "report.pdf",
        fileSize: 2048,
        type: "file",
        tags: ["finance"],
      },
    ]);
  });
});
