import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  itemFindFirst: vi.fn(),
  itemUpdateMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { item: { findFirst: mocks.itemFindFirst, updateMany: mocks.itemUpdateMany } },
}));

import { savePromptContent } from "@/lib/db/items";

const LOADED_AT = new Date("2026-12-10T12:00:00.000Z");
const SAVED_AT = new Date("2026-12-21T20:00:00.000Z");
const PROMPT_WHERE = { id: "item_1", userId: "user_1", itemType: { name: "prompt", isSystem: true } };

const ROW = {
  id: "item_1",
  title: "Code review",
  description: null,
  content: "You are a reviewer.",
  url: null,
  fileName: null,
  fileSize: null,
  mimeType: null,
  language: null,
  isFavorite: false,
  isPinned: false,
  lastUsedAt: null,
  createdAt: LOADED_AT,
  updatedAt: SAVED_AT,
  itemType: { name: "prompt", isSystem: true },
  tags: [{ name: "review" }],
  collections: [{ collection: { id: "col_1", name: "AI" } }],
};

describe("savePromptContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.itemUpdateMany.mockResolvedValue({ count: 1 });
    mocks.itemFindFirst.mockResolvedValue(ROW);
  });

  it("writes only the content of the user's prompt, and only if it hasn't changed since it was loaded", async () => {
    await savePromptContent("user_1", "item_1", "You are a reviewer.", LOADED_AT);

    expect(mocks.itemUpdateMany).toHaveBeenCalledWith({
      where: { ...PROMPT_WHERE, updatedAt: LOADED_AT },
      data: { content: "You are a reviewer." },
    });
  });

  it("returns the saved item as the drawer shows it", async () => {
    const result = await savePromptContent("user_1", "item_1", "You are a reviewer.", LOADED_AT);

    expect(result.status).toBe("saved");
    expect(result.status === "saved" && result.item).toMatchObject({
      id: "item_1",
      type: "prompt",
      content: "You are a reviewer.",
      tags: ["review"],
      updatedAt: SAVED_AT,
    });
    expect(mocks.itemFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item_1", userId: "user_1" } }),
    );
  });

  it("answers changed when the prompt was edited after it was loaded", async () => {
    mocks.itemUpdateMany.mockResolvedValue({ count: 0 });
    mocks.itemFindFirst.mockResolvedValue({ id: "item_1" });

    await expect(savePromptContent("user_1", "item_1", "New", LOADED_AT)).resolves.toEqual({ status: "changed" });
    expect(mocks.itemFindFirst).toHaveBeenCalledWith({ where: PROMPT_WHERE, select: { id: true } });
  });

  it("answers missing for an item that is gone, another user's or not a prompt", async () => {
    mocks.itemUpdateMany.mockResolvedValue({ count: 0 });
    mocks.itemFindFirst.mockResolvedValue(null);

    await expect(savePromptContent("user_1", "item_1", "New", LOADED_AT)).resolves.toEqual({ status: "missing" });
  });

  it("answers missing when the item is deleted right after the write", async () => {
    mocks.itemFindFirst.mockResolvedValue(null);

    await expect(savePromptContent("user_1", "item_1", "New", LOADED_AT)).resolves.toEqual({ status: "missing" });
  });
});
