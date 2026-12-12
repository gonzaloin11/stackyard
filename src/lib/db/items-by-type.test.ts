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
      },
    ]);
  });
});
