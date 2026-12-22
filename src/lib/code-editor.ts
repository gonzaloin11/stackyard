// Helpers for the Monaco-based CodeEditor. Kept out of the component so they can be unit tested.

import type { editor } from "monaco-editor";
import type { EditorPreferences } from "@/lib/constants/editor-preferences";

export const CODE_EDITOR_MAX_HEIGHT = 400;
// One line with padding when displaying; edit mode starts taller so there is room to type
export const CODE_EDITOR_MIN_HEIGHT = 42;
export const CODE_EDITOR_EDIT_MIN_HEIGHT = 120;
// Space above the first line and below the last
export const CODE_EDITOR_VERTICAL_PADDING = 12;

// Common names people type for a language, mapped to Monaco's language ids
const LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  py: "python",
  rb: "ruby",
  rs: "rust",
  golang: "go",
  cs: "csharp",
  "c#": "csharp",
  "c++": "cpp",
  kt: "kotlin",
  sh: "shell",
  bash: "shell",
  zsh: "shell",
  console: "shell",
  terminal: "shell",
  ps1: "powershell",
  pwsh: "powershell",
  yml: "yaml",
  md: "markdown",
  docker: "dockerfile",
  htm: "html",
  postgres: "sql",
  postgresql: "sql",
  mysql: "sql",
  gql: "graphql",
  toml: "ini",
};

// Languages Monaco highlights under their own name
const MONACO_LANGUAGES = new Set([
  "typescript",
  "javascript",
  "python",
  "ruby",
  "rust",
  "go",
  "java",
  "csharp",
  "cpp",
  "c",
  "kotlin",
  "swift",
  "php",
  "shell",
  "powershell",
  "yaml",
  "json",
  "markdown",
  "dockerfile",
  "html",
  "css",
  "scss",
  "less",
  "xml",
  "sql",
  "graphql",
  "ini",
  "lua",
  "r",
  "dart",
  "scala",
  "perl",
  "elixir",
  "plaintext",
]);

// "TS" -> "typescript", "bash" -> "shell"; anything Monaco doesn't know shows as plain text
export function monacoLanguage(language: string | null | undefined): string {
  const name = language?.trim().toLowerCase();
  if (!name) return "plaintext";
  const id = LANGUAGE_ALIASES[name] ?? name;
  return MONACO_LANGUAGES.has(id) ? id : "plaintext";
}

// The editor grows with its content, between the minimum and the 400px cap; past the cap it scrolls
export function clampEditorHeight(contentHeight: number, minHeight = CODE_EDITOR_MIN_HEIGHT): number {
  if (!Number.isFinite(contentHeight)) return minHeight;
  return Math.min(CODE_EDITOR_MAX_HEIGHT, Math.max(minHeight, Math.ceil(contentHeight)));
}

// Line height grows with the font size, keeping the original 12px / 18px proportion
export function editorLineHeight(fontSize: number): number {
  return Math.round(fontSize * 1.5);
}

interface MonacoEditorOptionsInput {
  preferences: EditorPreferences;
  readOnly: boolean;
  ariaLabel: string;
  lineHeight: number;
}

// Monaco's options for the user's settings from /settings, display or edit mode
export function monacoEditorOptions({
  preferences,
  readOnly,
  ariaLabel,
  lineHeight,
}: MonacoEditorOptionsInput): editor.IStandaloneEditorConstructionOptions {
  return {
    readOnly,
    domReadOnly: readOnly,
    ariaLabel,
    automaticLayout: true,
    fixedOverflowWidgets: true,
    fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: preferences.fontSize,
    lineHeight,
    padding: { top: CODE_EDITOR_VERTICAL_PADDING, bottom: CODE_EDITOR_VERTICAL_PADDING },
    tabSize: preferences.tabSize,
    // Monaco would otherwise guess the tab size from the content's indentation and ignore the setting
    detectIndentation: false,
    wordWrap: preferences.wordWrap ? "on" : "off",
    minimap: { enabled: preferences.minimap },
    scrollBeyondLastLine: false,
    lineNumbersMinChars: 3,
    lineDecorationsWidth: 8,
    glyphMargin: false,
    folding: false,
    overviewRulerLanes: 0,
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,
    renderLineHighlight: readOnly ? "none" : "line",
    // Snippets are fragments: no red squiggles for missing imports or undeclared names
    renderValidationDecorations: "off",
    quickSuggestions: false,
    suggestOnTriggerCharacters: false,
    wordBasedSuggestions: "off",
    // No type popups over snippet code
    hover: { enabled: "off" },
    contextmenu: false,
    scrollbar: {
      // Below the 400px cap the editor doesn't scroll, so let the wheel scroll the drawer
      alwaysConsumeMouseWheel: false,
      useShadows: false,
      verticalScrollbarSize: 8,
      horizontalScrollbarSize: 8,
    },
  };
}

export interface CodeLanguageOption {
  // What the item stores; "" is plain text
  value: string;
  label: string;
}

// The languages the item forms offer, plain text first, then by label. Each value maps to a
// Monaco language through monacoLanguage, so picking one highlights the editor at once.
export const CODE_LANGUAGES: readonly CodeLanguageOption[] = [
  { value: "", label: "Plain text" },
  { value: "bash", label: "Bash" },
  { value: "c", label: "C" },
  { value: "csharp", label: "C#" },
  { value: "cpp", label: "C++" },
  { value: "css", label: "CSS" },
  { value: "dart", label: "Dart" },
  { value: "dockerfile", label: "Dockerfile" },
  { value: "go", label: "Go" },
  { value: "graphql", label: "GraphQL" },
  { value: "html", label: "HTML" },
  { value: "ini", label: "INI / TOML" },
  { value: "java", label: "Java" },
  { value: "javascript", label: "JavaScript" },
  { value: "json", label: "JSON" },
  { value: "kotlin", label: "Kotlin" },
  { value: "lua", label: "Lua" },
  { value: "markdown", label: "Markdown" },
  { value: "php", label: "PHP" },
  { value: "powershell", label: "PowerShell" },
  { value: "python", label: "Python" },
  { value: "ruby", label: "Ruby" },
  { value: "rust", label: "Rust" },
  { value: "scss", label: "SCSS" },
  { value: "sql", label: "SQL" },
  { value: "swift", label: "Swift" },
  { value: "typescript", label: "TypeScript" },
  { value: "xml", label: "XML" },
  { value: "yaml", label: "YAML" },
];

// The options for an item whose stored language may predate the list ("ts", "rb"): that value is
// added as its own option, so opening and saving the item keeps it
export function codeLanguageOptions(current: string): readonly CodeLanguageOption[] {
  if (CODE_LANGUAGES.some((option) => option.value === current)) return CODE_LANGUAGES;
  return [...CODE_LANGUAGES, { value: current, label: current }];
}
