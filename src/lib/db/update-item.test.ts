import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemUpdate: vi.fn(),
  transaction: vi.fn(),
  collectionCount: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { findFirst: mocks.itemFindFirst, update: mocks.itemUpdate },
    $transaction: mocks.transaction,
  },
}));

import { CollectionNotFoundError } from "@/lib/db/collections";
import { updateItem } from "@/lib/db/items";
import type { UpdateItemInput } from "@/lib/validations/items";

const CREATED_AT = new Date("2026-12-01T10:00:00Z");
const UPDATED_AT = new Date("2026-12-12T10:00:00Z");
const FILE = { key: "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf", name: "Report.pdf", size: 2048, mimeType: "application/pdf" };

const INPUT: UpdateItemInput = {
  title: "Clean merged branches",
  description: "Prune remote refs",
  content: "git fetch --prune",
  language: "bash",
  url: "https://git-scm.com",
  tags: ["git", "cleanup"],
};

const UPDATED_ROW = {
  id: "item_1",
  title: "Clean merged branches",
  description: "Prune remote refs",
  content: "git fetch --prune",
  url: null,
  fileName: null,
  fileSize: null,
  mimeType: null,
  language: "bash",
  isFavorite: false,
  isPinned: true,
  lastUsedAt: null,
  createdAt: CREATED_AT,
  updatedAt: UPDATED_AT,
  itemType: { name: "command", isSystem: true },
  tags: [{ name: "cleanup" }, { name: "git" }],
  collections: [{ collection: { id: "col_1", name: "CLI Essentials" } }],
};

function existingType(name: string, isSystem = true) {
  mocks.itemFindFirst.mockResolvedValue({ itemType: { name, isSystem } });
}

// The data of the first (fields + tag disconnect) and second (tag connects) update
function updateData(call: 0 | 1) {
  return mocks.itemUpdate.mock.calls[call]?.[0]?.data;
}

describe("updateItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The transaction runs its callback with the same mocked client; the second update returns the row
    mocks.transaction.mockImplementation((run: (tx: unknown) => unknown) =>
      run({ item: { update: mocks.itemUpdate }, collection: { count: mocks.collectionCount } }),
    );
    // Reset first: once-values a test didn't use would otherwise leak into the next one
    mocks.itemUpdate.mockReset().mockResolvedValueOnce({ id: "item_1" }).mockResolvedValueOnce(UPDATED_ROW);
  });

  it("looks the item up by id and owner first", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    await updateItem("user_1", "item_1", INPUT);

    expect(mocks.itemFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item_1", userId: "user_1" } }),
    );
  });

  it("returns null without writing when the user has no item with that id", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    expect(await updateItem("user_1", "missing", INPUT)).toBeNull();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("scopes both updates by id and owner, in one transaction", async () => {
    existingType("command");

    await updateItem("user_1", "item_1", INPUT);

    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.itemUpdate).toHaveBeenCalledTimes(2);
    for (const call of mocks.itemUpdate.mock.calls) {
      expect(call[0].where).toEqual({ id: "item_1", userId: "user_1" });
    }
  });

  it("disconnects every tag, then connects or creates each name for this user", async () => {
    existingType("command");

    await updateItem("user_1", "item_1", INPUT);

    expect(updateData(0).tags).toEqual({ set: [] });
    expect(updateData(1).tags).toEqual({
      connectOrCreate: [
        { where: { userId_name: { userId: "user_1", name: "git" } }, create: { name: "git", userId: "user_1" } },
        { where: { userId_name: { userId: "user_1", name: "cleanup" } }, create: { name: "cleanup", userId: "user_1" } },
      ],
    });
  });

  it("saves content and language for a command but not its URL", async () => {
    existingType("command");

    await updateItem("user_1", "item_1", INPUT);

    expect(updateData(0)).toEqual({
      title: INPUT.title,
      description: INPUT.description,
      content: INPUT.content,
      language: INPUT.language,
      tags: { set: [] },
    });
  });

  it("saves only the URL for a link", async () => {
    existingType("link");

    await updateItem("user_1", "item_1", INPUT);

    expect(updateData(0)).toEqual({
      title: INPUT.title,
      description: INPUT.description,
      url: INPUT.url,
      tags: { set: [] },
    });
  });

  it("saves only title, description and tags for a custom type", async () => {
    existingType("recipe", false);

    await updateItem("user_1", "item_1", INPUT);

    expect(updateData(0)).toEqual({ title: INPUT.title, description: INPUT.description, tags: { set: [] } });
  });

  it("replaces an image item's file with the verified upload", async () => {
    existingType("image");

    await updateItem("user_1", "item_1", INPUT, FILE);

    expect(updateData(0)).toEqual({
      title: INPUT.title,
      description: INPUT.description,
      ...{ fileKey: FILE.key, fileName: "Report.pdf", fileSize: 2048, mimeType: "application/pdf" },
      tags: { set: [] },
    });
  });

  it("keeps a file item's file when no upload is passed", async () => {
    existingType("file");

    await updateItem("user_1", "item_1", INPUT);

    expect(updateData(0)).toEqual({ title: INPUT.title, description: INPUT.description, tags: { set: [] } });
  });

  it("ignores an upload passed for a text item", async () => {
    existingType("command");

    await updateItem("user_1", "item_1", INPUT, FILE);

    expect(updateData(0)).not.toHaveProperty("fileKey");
  });

  it("clears a field saved as null", async () => {
    existingType("snippet");

    await updateItem("user_1", "item_1", { ...INPUT, description: null, language: null });

    expect(updateData(0)).toMatchObject({ description: null, language: null });
  });

  it("returns the updated item as the drawer shows it", async () => {
    existingType("command");

    const item = await updateItem("user_1", "item_1", INPUT);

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
      isFavorite: false,
      isPinned: true,
      lastUsedAt: null,
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
      type: "command",
      tags: ["cleanup", "git"],
      collections: [{ id: "col_1", name: "CLI Essentials" }],
    });
  });

  it("lets a database error reach the caller", async () => {
    existingType("command");
    mocks.itemUpdate.mockReset().mockRejectedValue(new Error("connection lost"));

    await expect(updateItem("user_1", "item_1", INPUT)).rejects.toThrow("connection lost");
  });

  describe("collections", () => {
    it("leaves the item's collections alone when no ids are given", async () => {
      existingType("command");

      await updateItem("user_1", "item_1", INPUT);

      expect(mocks.collectionCount).not.toHaveBeenCalled();
      expect(updateData(0)).not.toHaveProperty("collections");
      expect(updateData(1)).not.toHaveProperty("collections");
    });

    it("checks the ids, unlinks the others and adds the new ones, keeping existing links", async () => {
      existingType("command");
      mocks.collectionCount.mockResolvedValue(2);

      await updateItem("user_1", "item_1", { ...INPUT, collectionIds: ["col_1", "col_2"] });

      expect(mocks.collectionCount).toHaveBeenCalledWith({ where: { id: { in: ["col_1", "col_2"] }, userId: "user_1" } });
      expect(updateData(0).collections).toEqual({ deleteMany: { collectionId: { notIn: ["col_1", "col_2"] } } });
      // skipDuplicates keeps the rows already there, so their addedAt is untouched
      expect(updateData(1).collections).toEqual({
        createMany: { data: [{ collectionId: "col_1" }, { collectionId: "col_2" }], skipDuplicates: true },
      });
    });

    it("unlinks every collection for an empty set, without a check or a create", async () => {
      existingType("command");

      await updateItem("user_1", "item_1", { ...INPUT, collectionIds: [] });

      expect(mocks.collectionCount).not.toHaveBeenCalled();
      expect(updateData(0).collections).toEqual({ deleteMany: { collectionId: { notIn: [] } } });
      expect(updateData(1)).not.toHaveProperty("collections");
    });

    it("throws CollectionNotFoundError before writing when an id isn't the user's", async () => {
      existingType("command");
      mocks.collectionCount.mockResolvedValue(0);

      await expect(updateItem("user_1", "item_1", { ...INPUT, collectionIds: ["col_other"] })).rejects.toBeInstanceOf(
        CollectionNotFoundError,
      );
      expect(mocks.itemUpdate).not.toHaveBeenCalled();
    });
  });
});
