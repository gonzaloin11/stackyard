import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany } },
}));

import { getFileItems } from "@/lib/db/items";

const CREATED_AT = new Date("2026-12-01T09:00:00Z");
const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getFileItems", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries only the user's file items, newest edit first, with the file's name and size", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getFileItems("user_1");

    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_1", itemType: { name: "file", isSystem: true } },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: expect.objectContaining({ fileName: true, fileSize: true, createdAt: true }),
      })
    );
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

    const items = await getFileItems("user_1");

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
