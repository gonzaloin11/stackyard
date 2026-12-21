import { describe, expect, it } from "vitest";
import {
  CODE_EDITOR_EDIT_MIN_HEIGHT,
  CODE_EDITOR_MAX_HEIGHT,
  CODE_EDITOR_MIN_HEIGHT,
  CODE_LANGUAGES,
  clampEditorHeight,
  codeLanguageOptions,
  editorLineHeight,
  monacoLanguage,
} from "@/lib/code-editor";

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
