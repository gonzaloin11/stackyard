import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindMany: vi.fn(),
  itemCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findMany: mocks.itemFindMany, count: mocks.itemCount } },
}));

import { ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { getCollectionItems } from "@/lib/db/items";

const CREATED_AT = new Date("2026-12-01T09:00:00Z");
const UPDATED_AT = new Date("2026-12-10T10:00:00Z");

function row(overrides: Record<string, unknown>) {
  return {
    id: "item_1",
    title: "useAuth hook",
    description: null,
    lastUsedAt: null,
    updatedAt: UPDATED_AT,
    createdAt: CREATED_AT,
    itemType: { name: "snippet", isSystem: true },
    tags: [],
    content: null,
    url: null,
    fileName: null,
    fileSize: null,
    ...overrides,
  };
}

describe("getCollectionItems", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemCount.mockResolvedValue(2);
  });

  it("queries one page of the user's items linked to the collection, pinned first, then newest edit", async () => {
    mocks.itemFindMany.mockResolvedValue([]);

    await getCollectionItems("user_1", "col_1");

    const where = { userId: "user_1", collections: { some: { collectionId: "col_1" } } };
    expect(mocks.itemCount).toHaveBeenCalledWith({ where });
    expect(mocks.itemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }, { id: "asc" }],
        skip: 0,
        take: ITEMS_PER_PAGE,
        select: expect.objectContaining({
          content: true,
          url: true,
          fileName: true,
          fileSize: true,
          createdAt: true,
        }),
      }),
    );
  });

  it("returns each item with its type, tags, copy text and file details", async () => {
    mocks.itemFindMany.mockResolvedValue([
      row({ tags: [{ name: "react" }], content: "export function useAuth() {}" }),
      row({
        id: "item_2",
        title: "Cheatsheet",
        itemType: { name: "file", isSystem: true },
        fileName: "cheatsheet.pdf",
        fileSize: 1024,
      }),
    ]);

    const { items, total } = await getCollectionItems("user_1", "col_1");

    expect(total).toBe(2);
    expect(items).toEqual([
      {
        id: "item_1",
        title: "useAuth hook",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        createdAt: CREATED_AT,
        type: "snippet",
        tags: ["react"],
        copyText: "export function useAuth() {}",
        fileName: null,
        fileSize: null,
      },
      {
        id: "item_2",
        title: "Cheatsheet",
        description: null,
        lastUsedAt: null,
        updatedAt: UPDATED_AT,
        createdAt: CREATED_AT,
        type: "file",
        tags: [],
        copyText: null,
        fileName: "cheatsheet.pdf",
        fileSize: 1024,
      },
    ]);
  });

  it("gives custom-type items a null type", async () => {
    mocks.itemFindMany.mockResolvedValue([row({ itemType: { name: "recipe", isSystem: false } })]);

    const {
      items: [item],
    } = await getCollectionItems("user_1", "col_1");

    expect(item?.type).toBeNull();
  });

  it("lets a database error through", async () => {
    mocks.itemFindMany.mockRejectedValue(new Error("connection lost"));

    await expect(getCollectionItems("user_1", "col_1")).rejects.toThrow("connection lost");
  });
});
