import { describe, expect, it } from "vitest";
import {
  CODE_EDITOR_EDIT_MIN_HEIGHT,
  CODE_EDITOR_MAX_HEIGHT,
  CODE_EDITOR_MIN_HEIGHT,
  CODE_LANGUAGES,
  clampEditorHeight,
  CODE_EDITOR_VERTICAL_PADDING,
  codeLanguageOptions,
  editorLineHeight,
  monacoEditorOptions,
  monacoLanguage,
} from "@/lib/code-editor";
import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/constants/editor-preferences";

describe("monacoLanguage", () => {
  it("keeps a language Monaco knows by name", () => {
    expect(monacoLanguage("typescript")).toBe("typescript");
    expect(monacoLanguage("dockerfile")).toBe("dockerfile");
  });

  it("maps common aliases to Monaco ids", () => {
    expect(monacoLanguage("ts")).toBe("typescript");
    expect(monacoLanguage("bash")).toBe("shell");
    expect(monacoLanguage("yml")).toBe("yaml");
    expect(monacoLanguage("c#")).toBe("csharp");
  });

  it("ignores case and surrounding spaces", () => {
    expect(monacoLanguage("  TypeScript ")).toBe("typescript");
    expect(monacoLanguage("BASH")).toBe("shell");
  });

  it("falls back to plain text for empty or unknown languages", () => {
    expect(monacoLanguage(null)).toBe("plaintext");
    expect(monacoLanguage(undefined)).toBe("plaintext");
    expect(monacoLanguage("   ")).toBe("plaintext");
    expect(monacoLanguage("brainfuck")).toBe("plaintext");
  });
});

describe("clampEditorHeight", () => {
  it("uses the content height between the limits, rounded up", () => {
    expect(clampEditorHeight(200)).toBe(200);
    expect(clampEditorHeight(120.4)).toBe(121);
  });

  it("caps tall content at 400px", () => {
    expect(clampEditorHeight(2000)).toBe(CODE_EDITOR_MAX_HEIGHT);
    expect(CODE_EDITOR_MAX_HEIGHT).toBe(400);
  });

  it("keeps short content at the minimum", () => {
    expect(clampEditorHeight(10)).toBe(CODE_EDITOR_MIN_HEIGHT);
  });

  it("uses a given minimum, such as edit mode's taller one", () => {
    expect(clampEditorHeight(42, CODE_EDITOR_EDIT_MIN_HEIGHT)).toBe(CODE_EDITOR_EDIT_MIN_HEIGHT);
    expect(clampEditorHeight(300, CODE_EDITOR_EDIT_MIN_HEIGHT)).toBe(300);
    expect(clampEditorHeight(900, CODE_EDITOR_EDIT_MIN_HEIGHT)).toBe(CODE_EDITOR_MAX_HEIGHT);
  });

  it("uses the minimum when the height isn't a number", () => {
    expect(clampEditorHeight(Number.NaN)).toBe(CODE_EDITOR_MIN_HEIGHT);
    expect(clampEditorHeight(Number.POSITIVE_INFINITY, CODE_EDITOR_EDIT_MIN_HEIGHT)).toBe(CODE_EDITOR_EDIT_MIN_HEIGHT);
  });
});

describe("editorLineHeight", () => {
  it("keeps the original 12px font on an 18px line", () => {
    expect(editorLineHeight(12)).toBe(18);
  });

  it("scales with the font size, rounded to whole pixels", () => {
    expect(editorLineHeight(10)).toBe(15);
    expect(editorLineHeight(13)).toBe(20);
    expect(editorLineHeight(20)).toBe(30);
  });
});

describe("monacoEditorOptions", () => {
  const preferences: EditorPreferences = {
    fontSize: 16,
    tabSize: 4,
    wordWrap: false,
    minimap: true,
    theme: "monokai",
  };

  it("makes a read-only editor with no line highlight", () => {
    const options = monacoEditorOptions({
      preferences: DEFAULT_EDITOR_PREFERENCES,
      readOnly: true,
      ariaLabel: "Content",
      lineHeight: 18,
    });
    expect(options.readOnly).toBe(true);
    expect(options.domReadOnly).toBe(true);
    expect(options.renderLineHighlight).toBe("none");
  });

  it("makes an editable editor that highlights the current line", () => {
    const options = monacoEditorOptions({
      preferences: DEFAULT_EDITOR_PREFERENCES,
      readOnly: false,
      ariaLabel: "Content",
      lineHeight: 18,
    });
    expect(options.readOnly).toBe(false);
    expect(options.domReadOnly).toBe(false);
    expect(options.renderLineHighlight).toBe("line");
  });

  it("takes the font size, tab size, word wrap and minimap from the preferences", () => {
    const options = monacoEditorOptions({ preferences, readOnly: false, ariaLabel: "Content", lineHeight: 24 });
    expect(options.fontSize).toBe(16);
    expect(options.lineHeight).toBe(24);
    expect(options.tabSize).toBe(4);
    expect(options.wordWrap).toBe("off");
    expect(options.minimap).toEqual({ enabled: true });
  });

  it("wraps words and hides the minimap with the defaults", () => {
    const options = monacoEditorOptions({
      preferences: DEFAULT_EDITOR_PREFERENCES,
      readOnly: true,
      ariaLabel: "Content",
      lineHeight: 18,
    });
    expect(options.wordWrap).toBe("on");
    expect(options.minimap).toEqual({ enabled: false });
  });

  it("never guesses the tab size from the content", () => {
    const options = monacoEditorOptions({ preferences, readOnly: false, ariaLabel: "Content", lineHeight: 24 });
    expect(options.detectIndentation).toBe(false);
  });

  it("names the input and pads it top and bottom", () => {
    const options = monacoEditorOptions({ preferences, readOnly: true, ariaLabel: "Snippet code", lineHeight: 24 });
    expect(options.ariaLabel).toBe("Snippet code");
    expect(options.padding).toEqual({ top: CODE_EDITOR_VERTICAL_PADDING, bottom: CODE_EDITOR_VERTICAL_PADDING });
  });
});

describe("CODE_LANGUAGES", () => {
  it("starts with plain text as the empty value", () => {
    expect(CODE_LANGUAGES[0]).toEqual({ value: "", label: "Plain text" });
  });

  it("maps every other value to a language Monaco highlights", () => {
    for (const { value } of CODE_LANGUAGES.slice(1)) {
      expect(monacoLanguage(value), value).not.toBe("plaintext");
    }
  });

  it("has no duplicate values", () => {
    const values = CODE_LANGUAGES.map((option) => option.value);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe("codeLanguageOptions", () => {
  it("returns the list as is for a listed language or plain text", () => {
    expect(codeLanguageOptions("typescript")).toBe(CODE_LANGUAGES);
    expect(codeLanguageOptions("")).toBe(CODE_LANGUAGES);
  });

  it("adds a stored language that isn't listed as its own option", () => {
    const options = codeLanguageOptions("ts");
    expect(options).toHaveLength(CODE_LANGUAGES.length + 1);
    expect(options.at(-1)).toEqual({ value: "ts", label: "ts" });
  });
});
