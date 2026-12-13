import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findFirst: mocks.itemFindFirst } },
}));

import { getItemDetail } from "@/lib/db/items";

const CREATED_AT = new Date("2026-12-01T10:00:00Z");
const UPDATED_AT = new Date("2026-12-10T10:00:00Z");
const LAST_USED_AT = new Date("2026-12-11T10:00:00Z");

const ROW = {
  id: "item_1",
  title: "Clean merged branches",
  description: "Prune remote refs",
  content: "git fetch --prune",
  url: null,
  fileName: null,
  fileSize: null,
  mimeType: null,
  language: "bash",
  isFavorite: true,
  isPinned: false,
  lastUsedAt: LAST_USED_AT,
  createdAt: CREATED_AT,
  updatedAt: UPDATED_AT,
  itemType: { name: "command", isSystem: true },
  tags: [{ name: "cleanup" }, { name: "git" }],
  collections: [{ collection: { id: "col_1", name: "CLI Essentials" } }],
};

describe("getItemDetail", () => {
  beforeEach(() => vi.clearAllMocks());

  it("looks the item up by id and owner", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    await getItemDetail("user_1", "item_1");

    expect(mocks.itemFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item_1", userId: "user_1" } })
    );
  });

  it("returns the item with its type, tag names and collections", async () => {
    mocks.itemFindFirst.mockResolvedValue(ROW);

    const item = await getItemDetail("user_1", "item_1");

    expect(item).toEqual({
      id: "item_1",
      title: "Clean merged branches",
      description: "Prune remote refs",
      content: "git fetch --prune",
      url: null,
      fileName: null,
      fileSize: null,
      mimeType: null,
      language: "bash",
      isFavorite: true,
      isPinned: false,
      lastUsedAt: LAST_USED_AT,
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
      type: "command",
      tags: ["cleanup", "git"],
      collections: [{ id: "col_1", name: "CLI Essentials" }],
    });
  });

  it("returns a null type for custom item types", async () => {
    mocks.itemFindFirst.mockResolvedValue({ ...ROW, itemType: { name: "recipe", isSystem: false } });

    const item = await getItemDetail("user_1", "item_1");

    expect(item?.type).toBeNull();
  });

  it("returns null when the user has no item with that id", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    expect(await getItemDetail("user_1", "missing")).toBeNull();
  });
});
