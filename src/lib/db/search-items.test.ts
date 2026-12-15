import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany } },
}));

import { getSearchItems, SEARCH_ITEMS_LIMIT } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getSearchItems", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries only the user's items, newest edit first, capped at the search limit", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getSearchItems("user_1");

    expect(SEARCH_ITEMS_LIMIT).toBe(500);
    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_1" },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        take: SEARCH_ITEMS_LIMIT,
        select: expect.objectContaining({ content: true, url: true, fileName: true }),
      })
    );
  });

  it("returns summaries with a one-line preview instead of the full content", async () => {
    mocks.itemFindMany.mockResolvedValue([
      {
        id: "item_1",
        title: "Soft reset",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        itemType: { name: "command", isSystem: true },
        tags: [{ name: "git" }],
        content: "git reset\n  --soft HEAD~1",
        url: null,
        fileName: null,
      },
      {
        id: "item_2",
        title: "Team template",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        itemType: { name: "template", isSystem: false },
        tags: [],
        content: null,
        url: null,
        fileName: null,
      },
    ]);

    const items = await getSearchItems("user_1");

    expect(items).toEqual([
      {
        id: "item_1",
        title: "Soft reset",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        type: "command",
        tags: ["git"],
        preview: "git reset --soft HEAD~1",
      },
      {
        id: "item_2",
        title: "Team template",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        type: null,
        tags: [],
        preview: null,
      },
    ]);
    expect(items[0]).not.toHaveProperty("content");
  });
});
