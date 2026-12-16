import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
  itemCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany, count: mocks.itemCount } },
}));

import { ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { getItemsByType } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getItemsByType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemCount.mockResolvedValue(1);
  });

  it("queries one page of the user's items of that system type, pinned first, then newest edit", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getItemsByType("user_1", "snippet");

    const where = { userId: "user_1", itemType: { name: "snippet", isSystem: true } };
    expect(mocks.itemCount).toHaveBeenCalledWith({ where });
    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }, { id: "asc" }],
        skip: 0,
        take: ITEMS_PER_PAGE,
        // isFavorite feeds each card's star, isPinned its pin icon
        select: expect.objectContaining({ isFavorite: true, isPinned: true, content: true, url: true }),
      })
    );
  });

  it("skips the earlier pages' items and reports the page and total", async () => {
    mocks.itemCount.mockResolvedValue(ITEMS_PER_PAGE * 2 + 1);
    mocks.itemFindMany.mockResolvedValue([]);

    const result = await getItemsByType("user_1", "snippet", 2);

    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: ITEMS_PER_PAGE, take: ITEMS_PER_PAGE })
    );
    expect(result).toMatchObject({ page: 2, totalPages: 3, total: ITEMS_PER_PAGE * 2 + 1 });
  });

  it("returns item summaries with the type and tag names", async () => {
    mocks.itemFindMany.mockResolvedValue([
      {
        id: "item_1",
        title: "useAuth hook",
        description: "Auth hook",
        isFavorite: true,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        itemType: { name: "snippet", isSystem: true },
        tags: [{ name: "auth" }, { name: "react" }],
        content: "export function useAuth() {}",
        url: null,
      },
    ]);

    const { items } = await getItemsByType("user_1", "snippet");

    expect(items).toEqual([
      {
        id: "item_1",
        title: "useAuth hook",
        description: "Auth hook",
        isFavorite: true,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        type: "snippet",
        tags: ["auth", "react"],
        copyText: "export function useAuth() {}",
      },
    ]);
  });

  it("copies a link's URL and gives nothing to copy when the item has neither", async () => {
    const row = {
      title: "Item",
      description: null,
      lastUsedAt: null,
      updatedAt: UPDATED_AT,
      tags: [],
    };
    mocks.itemFindMany.mockResolvedValue([
      { ...row, id: "link_1", itemType: { name: "link", isSystem: true }, content: null, url: "https://nextjs.org" },
      { ...row, id: "note_1", itemType: { name: "note", isSystem: true }, content: "", url: null },
    ]);

    const { items } = await getItemsByType("user_1", "link");

    expect(items.map((item) => item.copyText)).toEqual(["https://nextjs.org", null]);
  });
});
