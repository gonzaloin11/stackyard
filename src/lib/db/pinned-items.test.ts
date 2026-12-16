import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany } },
}));

import { getPinnedItems } from "@/lib/db/items";

const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

describe("getPinnedItems", () => {
  beforeEach(() => vi.clearAllMocks());

  it("queries at most 10 of the user's pinned items, newest edit first", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getPinnedItems("user_1");

    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user_1", isPinned: true },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        take: 10,
      })
    );
  });

  it("returns item summaries with the type and tag names", async () => {
    mocks.itemFindMany.mockResolvedValue([
      {
        id: "item_1",
        title: "git reset",
        description: null,
        isPinned: true,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        itemType: { name: "command", isSystem: true },
        tags: [{ name: "git" }],
      },
    ]);

    expect(await getPinnedItems("user_1")).toEqual([
      {
        id: "item_1",
        title: "git reset",
        description: null,
        isPinned: true,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        type: "command",
        tags: ["git"],
      },
    ]);
  });
});
