import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemTypeFindFirst: vi.fn(),
  itemCreate: vi.fn(),
  collectionCount: vi.fn(),
  transaction: vi.fn(),
  assertCanCreateItem: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    itemType: { findFirst: mocks.itemTypeFindFirst },
    item: { create: mocks.itemCreate },
    $transaction: mocks.transaction,
  },
}));

vi.mock("@/lib/db/usage-limits", () => ({ assertCanCreateItem: mocks.assertCanCreateItem }));

import { CollectionNotFoundError } from "@/lib/db/collections";
import { createItem } from "@/lib/db/items";
import { PlanLimitError } from "@/lib/usage-limits";
import type { CreateItemInput } from "@/lib/validations/items";

const CREATED_AT = new Date("2026-12-12T10:00:00Z");
const FILE = { key: "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-Report.pdf", name: "Report.pdf", size: 2048, mimeType: "application/pdf" };

const INPUT: CreateItemInput = {
  type: "command",
  title: "Clean merged branches",
  description: "Prune remote refs",
  content: "git fetch --prune",
  language: "bash",
  url: "https://git-scm.com",
  tags: ["git", "cleanup"],
};

const CREATED_ROW = {
  id: "item_new",
  title: "Clean merged branches",
  description: "Prune remote refs",
  content: "git fetch --prune",
  url: null,
  fileName: null,
  language: "bash",
  isFavorite: false,
  isPinned: false,
  lastUsedAt: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  itemType: { name: "command", isSystem: true },
  tags: [{ name: "cleanup" }, { name: "git" }],
  collections: [],
};

// The transaction client every test's transaction callback receives
const TX = { item: { create: mocks.itemCreate }, collection: { count: mocks.collectionCount } };

function createData() {
  return mocks.itemCreate.mock.calls[0]?.[0]?.data;
}

describe("createItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "sys_command" });
    mocks.itemCreate.mockResolvedValue(CREATED_ROW);
    mocks.assertCanCreateItem.mockResolvedValue(undefined);
    // The transaction runs its callback with the same mocked client
    mocks.transaction.mockImplementation((run: (tx: unknown) => unknown) => run(TX));
  });

  describe("plan limits", () => {
    it("checks the limit for this user and type first, inside a Serializable transaction", async () => {
      mocks.collectionCount.mockResolvedValue(1);

      await createItem("user_1", { ...INPUT, collectionIds: ["col_1"] });

      expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
      expect(mocks.assertCanCreateItem).toHaveBeenCalledWith(TX, "user_1", "command");
      const checkOrder = mocks.assertCanCreateItem.mock.invocationCallOrder[0] ?? Infinity;
      expect(checkOrder).toBeLessThan(mocks.collectionCount.mock.invocationCallOrder[0] ?? -1);
      expect(checkOrder).toBeLessThan(mocks.itemCreate.mock.invocationCallOrder[0] ?? -1);
    });

    it("rolls back with nothing created when the user is over a limit", async () => {
      const limit = new PlanLimitError("items");
      mocks.assertCanCreateItem.mockRejectedValue(limit);

      await expect(createItem("user_1", INPUT)).rejects.toBe(limit);
      expect(mocks.itemCreate).not.toHaveBeenCalled();
    });
  });

  it("looks the type up as a system type by name", async () => {
    await createItem("user_1", INPUT);

    expect(mocks.itemTypeFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { name: "command", isSystem: true, userId: null } }),
    );
  });

  it("creates the item for the user with that type and returns it as the drawer shows it", async () => {
    const item = await createItem("user_1", INPUT);

    expect(createData()).toMatchObject({ userId: "user_1", itemTypeId: "sys_command", title: "Clean merged branches" });
    expect(item).toEqual({
      id: "item_new",
      title: "Clean merged branches",
      description: "Prune remote refs",
      type: "command",
      tags: ["cleanup", "git"],
      lastUsedAt: null,
      updatedAt: CREATED_AT,
      content: "git fetch --prune",
      url: null,
      fileName: null,
      language: "bash",
      isFavorite: false,
      isPinned: false,
      createdAt: CREATED_AT,
      collections: [],
    });
  });

  it("connects or creates each tag for this user", async () => {
    await createItem("user_1", INPUT);

    expect(createData().tags).toEqual({
      connectOrCreate: [
        { where: { userId_name: { userId: "user_1", name: "git" } }, create: { name: "git", userId: "user_1" } },
        { where: { userId_name: { userId: "user_1", name: "cleanup" } }, create: { name: "cleanup", userId: "user_1" } },
      ],
    });
  });

  it("writes content and language but not the URL for a command", async () => {
    await createItem("user_1", INPUT);

    expect(createData()).toMatchObject({ content: "git fetch --prune", language: "bash" });
    expect(createData()).not.toHaveProperty("url");
  });

  it("writes only the URL for a link", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "sys_link" });

    await createItem("user_1", { ...INPUT, type: "link" });

    expect(createData()).toMatchObject({ url: "https://git-scm.com" });
    expect(createData()).not.toHaveProperty("content");
    expect(createData()).not.toHaveProperty("language");
  });

  it("writes content but no language for a note", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "sys_note" });

    await createItem("user_1", { ...INPUT, type: "note" });

    expect(createData()).toMatchObject({ content: "git fetch --prune" });
    expect(createData()).not.toHaveProperty("language");
    expect(createData()).not.toHaveProperty("url");
  });

  it("stores the verified upload for a file item, and no content, language or URL", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue({ id: "sys_file" });

    await createItem("user_1", { ...INPUT, type: "file" }, FILE);

    expect(createData()).toMatchObject({ fileKey: FILE.key, fileName: "Report.pdf", fileSize: 2048, mimeType: "application/pdf" });
    expect(createData()).not.toHaveProperty("content");
    expect(createData()).not.toHaveProperty("url");
  });

  it("ignores an upload passed with a text type", async () => {
    await createItem("user_1", INPUT, FILE);

    expect(createData()).not.toHaveProperty("fileKey");
  });

  it("throws without creating when the system type is missing", async () => {
    mocks.itemTypeFindFirst.mockResolvedValue(null);

    await expect(createItem("user_1", INPUT)).rejects.toThrow('System item type "command" is missing');
    expect(mocks.itemCreate).not.toHaveBeenCalled();
  });

  describe("collections", () => {
    it("links no collection and checks none when no ids are given", async () => {
      await createItem("user_1", INPUT);

      expect(mocks.collectionCount).not.toHaveBeenCalled();
      expect(createData()).not.toHaveProperty("collections");
    });

    it("checks every id belongs to the user, then links each in the same create", async () => {
      mocks.collectionCount.mockResolvedValue(2);

      await createItem("user_1", { ...INPUT, collectionIds: ["col_1", "col_2"] });

      expect(mocks.collectionCount).toHaveBeenCalledWith({ where: { id: { in: ["col_1", "col_2"] }, userId: "user_1" } });
      expect(createData().collections).toEqual({ create: [{ collectionId: "col_1" }, { collectionId: "col_2" }] });
      expect(mocks.transaction).toHaveBeenCalledTimes(1);
    });

    it("throws CollectionNotFoundError without creating when an id isn't the user's", async () => {
      mocks.collectionCount.mockResolvedValue(1);

      await expect(createItem("user_1", { ...INPUT, collectionIds: ["col_1", "col_other"] })).rejects.toBeInstanceOf(
        CollectionNotFoundError,
      );
      expect(mocks.itemCreate).not.toHaveBeenCalled();
    });
  });
});
