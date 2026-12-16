import { describe, expect, it } from "vitest";
import { EDITOR_THEMES } from "@/lib/constants/editor-preferences";
import { EDITOR_THEME_DATA, monacoThemeId } from "@/lib/editor-themes";

describe("monacoThemeId", () => {
  it("prefixes the theme so it never replaces Monaco's built-in vs-dark", () => {
    expect(monacoThemeId("vs-dark")).toBe("devstash-vs-dark");
    expect(monacoThemeId("github-dark")).toBe("devstash-github-dark");
  });
});

describe("EDITOR_THEME_DATA", () => {
  it.each(EDITOR_THEMES)("defines %s as a dark theme with its own background", (theme) => {
    const data = EDITOR_THEME_DATA[theme];

    expect(data.base).toBe("vs-dark");
    expect(data.colors["editor.background"]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("keeps the app's #0a0a0a background for vs-dark, as before preferences existed", () => {
    expect(EDITOR_THEME_DATA["vs-dark"].colors["editor.background"]).toBe("#0a0a0a");
  });
});
