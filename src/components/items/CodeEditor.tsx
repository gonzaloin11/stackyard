"use client";

import Editor, { loader, type BeforeMount, type OnMount } from "@monaco-editor/react";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { COPY_LABELS, useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import {
  CODE_EDITOR_EDIT_MIN_HEIGHT,
  CODE_EDITOR_MIN_HEIGHT,
  clampEditorHeight,
  monacoLanguage,
} from "@/lib/code-editor";
import { cn } from "@/lib/utils";

// Monaco loads from jsDelivr at runtime instead of being bundled. Keep this in step with the
// `monaco-editor` version in package.json, which only provides the types.
const MONACO_VERSION = "0.58.0";
loader.config({ paths: { vs: `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs` } });

const THEME = "devstash-dark";
const LINE_HEIGHT = 18;
const VERTICAL_PADDING = 12;

// Tab indents in edit mode, so keyboard users need Monaco's toggle to leave the editor
export const CODE_EDITOR_KEYBOARD_HINT = "Tab indents. Press Ctrl+M (Ctrl+Shift+M on Mac) to move focus with Tab.";

// Matches the app's dark tokens: background #0a0a0a, translucent white for borders and scrollbars
const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#0a0a0a",
      "editor.lineHighlightBackground": "#ffffff0a",
      "editorLineNumber.foreground": "#525252",
      "editorLineNumber.activeForeground": "#a3a3a3",
      "editorGutter.background": "#0a0a0a",
      "scrollbarSlider.background": "#ffffff1f",
      "scrollbarSlider.hoverBackground": "#ffffff33",
      "scrollbarSlider.activeBackground": "#ffffff4d",
      "scrollbar.shadow": "#00000000",
    },
  });
};

interface CodeEditorProps {
  value: string;
  // The item's language as typed ("ts", "bash"); shown in the header and mapped for highlighting
  language: string | null;
  // Display mode when true; edit mode needs onChange
  readOnly?: boolean;
  onChange?: (value: string) => void;
  maxLength?: number;
  // Accessible name for Monaco's input, and the visible label and error/hint it belongs to
  ariaLabel: string;
  labelId?: string;
  describedById?: string;
  isInvalid?: boolean;
}

// Monaco in a macOS-style window: traffic-light dots, the language and a copy button in the header.
// Grows with its content up to 400px, then scrolls.
export function CodeEditor({
  value,
  language,
  readOnly = false,
  onChange,
  maxLength,
  ariaLabel,
  labelId,
  describedById,
  isInvalid = false,
}: CodeEditorProps) {
  const minHeight = readOnly ? CODE_EDITOR_MIN_HEIGHT : CODE_EDITOR_EDIT_MIN_HEIGHT;
  // First guess from the line count; Monaco reports the real height once mounted
  const [height, setHeight] = useState(() =>
    clampEditorHeight(value.split("\n").length * LINE_HEIGHT + VERTICAL_PADDING * 2, minHeight),
  );
  const { status: copyStatus, copy } = useCopyToClipboard();
  const languageLabel = language?.trim() || "plain text";

  const handleMount: OnMount = (editor, monaco) => {
    setHeight(clampEditorHeight(editor.getContentHeight(), minHeight));
    editor.onDidContentSizeChange((event) => setHeight(clampEditorHeight(event.contentHeight, minHeight)));
    // Geist Mono loads after Monaco measures its glyphs; measure again so the cursor lines up
    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
  };

  function handleChange(next: string | undefined) {
    if (!onChange) return;
    const text = next ?? "";
    // Monaco has no maxLength; trimming here pushes the shorter value back into the editor
    onChange(maxLength !== undefined && text.length > maxLength ? text.slice(0, maxLength) : text);
  }

  // While Monaco loads (or if the CDN is unreachable), the same text in a plain element
  const fallback = readOnly ? (
    <pre className="h-full w-full overflow-auto [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] px-4 py-3 font-mono text-xs leading-[18px] whitespace-pre-wrap break-words text-neutral-300">
      {value}
    </pre>
  ) : (
    <textarea
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => handleChange(event.target.value)}
      maxLength={maxLength}
      spellCheck={false}
      className="h-full w-full resize-none [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] bg-transparent px-4 py-3 font-mono text-xs leading-[18px] text-neutral-200 outline-none"
    />
  );

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={describedById}
      className={cn(
        "code-editor overflow-hidden rounded-lg border border-border bg-[#0a0a0a]",
        !readOnly && "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        isInvalid && "border-destructive ring-3 ring-destructive/20",
      )}
    >
      <div className="flex items-center gap-3 border-b border-border bg-neutral-900 px-3 py-1.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{languageLabel}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => void copy(value)}
          disabled={value === ""}
          aria-label={copyStatus === "idle" ? "Copy code" : COPY_LABELS[copyStatus]}
        >
          {copyStatus === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
        <span role="status" className="sr-only">
          {copyStatus === "idle" ? "" : COPY_LABELS[copyStatus]}
        </span>
      </div>

      <Editor
        value={value}
        language={monacoLanguage(language)}
        theme={THEME}
        beforeMount={defineTheme}
        onMount={handleMount}
        onChange={handleChange}
        loading={fallback}
        height={height}
        options={{
          readOnly,
          domReadOnly: readOnly,
          ariaLabel,
          automaticLayout: true,
          fixedOverflowWidgets: true,
          fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          fontSize: 12,
          lineHeight: LINE_HEIGHT,
          padding: { top: VERTICAL_PADDING, bottom: VERTICAL_PADDING },
          tabSize: 2,
          wordWrap: "on",
          minimap: { enabled: false },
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
        }}
      />
    </div>
  );
}
