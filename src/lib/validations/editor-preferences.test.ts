import { describe, expect, it } from "vitest";
import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/constants/editor-preferences";
import { editorPreferencesSchema, parseEditorPreferences } from "@/lib/validations/editor-preferences";

const PREFERENCES = { fontSize: 16, tabSize: 8, wordWrap: false, minimap: true, theme: "github-dark" } as const;

describe("editorPreferencesSchema", () => {
  it("accepts every field set to a listed value", () => {
    expect(editorPreferencesSchema.parse(PREFERENCES)).toEqual(PREFERENCES);
  });

  it("accepts the defaults", () => {
    expect(editorPreferencesSchema.safeParse(DEFAULT_EDITOR_PREFERENCES).success).toBe(true);
  });

  it("rejects a font size given as a string", () => {
    expect(editorPreferencesSchema.safeParse({ ...PREFERENCES, fontSize: "16" }).success).toBe(false);
  });

  it("rejects Monaco's built-in light theme, which isn't offered", () => {
    expect(editorPreferencesSchema.safeParse({ ...PREFERENCES, theme: "vs" }).success).toBe(false);
  });
});

describe("parseEditorPreferences", () => {
  it("returns stored preferences unchanged", () => {
    expect(parseEditorPreferences(PREFERENCES)).toEqual(PREFERENCES);
  });

  it.each([
    ["null (never saved)", null],
    ["undefined (no user)", undefined],
    ["a string", "vs-dark"],
    ["an array", [12, 2]],
  ])("gives the defaults for %s", (_case, value) => {
    expect(parseEditorPreferences(value)).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("fills missing fields with their defaults", () => {
    expect(parseEditorPreferences({ fontSize: 18 })).toEqual({ ...DEFAULT_EDITOR_PREFERENCES, fontSize: 18 });
  });

  it("replaces only the invalid fields with their defaults", () => {
    const stored = { fontSize: 99, tabSize: 4, wordWrap: "yes", minimap: true, theme: "dracula" };

    expect(parseEditorPreferences(stored)).toEqual({
      fontSize: DEFAULT_EDITOR_PREFERENCES.fontSize,
      tabSize: 4,
      wordWrap: DEFAULT_EDITOR_PREFERENCES.wordWrap,
      minimap: true,
      theme: DEFAULT_EDITOR_PREFERENCES.theme,
    });
  });

  it("drops fields the app doesn't know", () => {
    expect(parseEditorPreferences({ ...PREFERENCES, lineNumbers: false })).toEqual(PREFERENCES);
  });
});
