import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany } },
}));

import { getItemsByType } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getItemsByType", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries only the user's items of that system type, newest edit first", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getItemsByType("user_1", "snippet");

    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_1", itemType: { name: "snippet", isSystem: true } },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        select: expect.objectContaining({ content: true, url: true }),
      })
    );
  });

  it("returns item summaries with the type and tag names", async () => {
    mocks.itemFindMany.mockResolvedValue([
      {
        id: "item_1",
        title: "useAuth hook",
        description: "Auth hook",
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        itemType: { name: "snippet", isSystem: true },
        tags: [{ name: "auth" }, { name: "react" }],
        content: "export function useAuth() {}",
        url: null,
      },
    ]);

    const items = await getItemsByType("user_1", "snippet");

    expect(items).toEqual([
      {
        id: "item_1",
        title: "useAuth hook",
        description: "Auth hook",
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

    const items = await getItemsByType("user_1", "link");

    expect(items.map((item) => item.copyText)).toEqual(["https://nextjs.org", null]);
  });
});
