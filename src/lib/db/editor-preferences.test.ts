import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  userUpdateMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: mocks.userFindUnique, updateMany: mocks.userUpdateMany } },
}));

import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/constants/editor-preferences";
import { getEditorPreferences, saveEditorPreferences } from "@/lib/db/users";

const PREFERENCES: EditorPreferences = { fontSize: 14, tabSize: 4, wordWrap: false, minimap: true, theme: "monokai" };

describe("getEditorPreferences", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads only the preferences column of the user's own row", async () => {
    mocks.userFindUnique.mockResolvedValue({ editorPreferences: PREFERENCES });

    expect(await getEditorPreferences("user_1")).toEqual(PREFERENCES);
    expect(mocks.userFindUnique).toHaveBeenCalledWith({
      where: { id: "user_1" },
      select: { editorPreferences: true },
    });
  });

  it("gives the defaults when nothing was saved yet", async () => {
    mocks.userFindUnique.mockResolvedValue({ editorPreferences: null });

    expect(await getEditorPreferences("user_1")).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("gives the defaults when the user no longer exists", async () => {
    mocks.userFindUnique.mockResolvedValue(null);

    expect(await getEditorPreferences("user_1")).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("fills invalid stored fields with defaults", async () => {
    mocks.userFindUnique.mockResolvedValue({ editorPreferences: { ...PREFERENCES, theme: "dracula" } });

    expect(await getEditorPreferences("user_1")).toEqual({ ...PREFERENCES, theme: "vs-dark" });
  });
});

describe("saveEditorPreferences", () => {
  beforeEach(() => vi.clearAllMocks());

  it("replaces the preferences on the user's own row", async () => {
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });

    expect(await saveEditorPreferences("user_1", PREFERENCES)).toBe(true);
    expect(mocks.userUpdateMany).toHaveBeenCalledWith({
      where: { id: "user_1" },
      data: { editorPreferences: PREFERENCES },
    });
  });

  it("answers false when the user no longer exists", async () => {
    mocks.userUpdateMany.mockResolvedValue({ count: 0 });

    expect(await saveEditorPreferences("user_1", PREFERENCES)).toBe(false);
  });
});
