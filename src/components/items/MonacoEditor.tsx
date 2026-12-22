"use client";

import Editor, { loader, type BeforeMount, type OnMount } from "@monaco-editor/react";
import { useState, type ReactNode } from "react";
import { useEditorPreferences } from "@/components/settings/EditorPreferencesProvider";
import {
  CODE_EDITOR_EDIT_MIN_HEIGHT,
  CODE_EDITOR_MIN_HEIGHT,
  CODE_EDITOR_VERTICAL_PADDING,
  clampEditorHeight,
  editorLineHeight,
  monacoEditorOptions,
  monacoLanguage,
} from "@/lib/code-editor";
import { EDITOR_THEMES } from "@/lib/constants/editor-preferences";
import { EDITOR_THEME_DATA, monacoThemeId } from "@/lib/editor-themes";

// Monaco loads from jsDelivr at runtime instead of being bundled. Keep this in step with the
// `monaco-editor` version in package.json, which only provides the types.
const MONACO_VERSION = "0.58.0";
loader.config({ paths: { vs: `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs` } });

// Every theme the user can pick, so switching it on /settings needs no new definition
const defineThemes: BeforeMount = (monaco) => {
  for (const theme of EDITOR_THEMES) monaco.editor.defineTheme(monacoThemeId(theme), EDITOR_THEME_DATA[theme]);
};

interface MonacoEditorProps {
  value: string;
  language: string | null;
  readOnly: boolean;
  ariaLabel: string;
  // Shown while Monaco loads from the CDN, or for good if it can't
  fallback: ReactNode;
  onChange: (value: string | undefined) => void;
}

// Monaco with the user's settings from /settings. Suspends until AppShell's preferences query answers.
export function MonacoEditor({ value, language, readOnly, ariaLabel, fallback, onChange }: MonacoEditorProps) {
  const preferences = useEditorPreferences();
  const lineHeight = editorLineHeight(preferences.fontSize);
  const minHeight = readOnly ? CODE_EDITOR_MIN_HEIGHT : CODE_EDITOR_EDIT_MIN_HEIGHT;
  // First guess from the line count; Monaco reports the real height once mounted, and again
  // whenever a font size or word wrap change moves it
  const [height, setHeight] = useState(() =>
    clampEditorHeight(value.split("\n").length * lineHeight + CODE_EDITOR_VERTICAL_PADDING * 2, minHeight),
  );

  const handleMount: OnMount = (editor, monaco) => {
    setHeight(clampEditorHeight(editor.getContentHeight(), minHeight));
    editor.onDidContentSizeChange((event) => setHeight(clampEditorHeight(event.contentHeight, minHeight)));
    // Geist Mono loads after Monaco measures its glyphs; measure again so the cursor lines up
    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
  };

  return (
    <Editor
      value={value}
      language={monacoLanguage(language)}
      theme={monacoThemeId(preferences.theme)}
      beforeMount={defineThemes}
      onMount={handleMount}
      onChange={onChange}
      loading={fallback}
      height={height}
      options={monacoEditorOptions({ preferences, readOnly, ariaLabel, lineHeight })}
    />
  );
}
