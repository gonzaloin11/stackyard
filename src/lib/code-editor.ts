// Helpers for the Monaco-based CodeEditor. Kept out of the component so they can be unit tested.

export const CODE_EDITOR_MAX_HEIGHT = 400;
// One line with padding when displaying; edit mode starts taller so there is room to type
export const CODE_EDITOR_MIN_HEIGHT = 42;
export const CODE_EDITOR_EDIT_MIN_HEIGHT = 120;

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
