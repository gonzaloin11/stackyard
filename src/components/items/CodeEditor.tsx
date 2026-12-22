"use client";

import Editor, { loader, type BeforeMount, type OnMount } from "@monaco-editor/react";
import { Suspense, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CopyIconButton } from "@/components/items/CopyIconButton";
import { ExplainCodeButton } from "@/components/items/ExplainCodeButton";
import { MarkdownContent } from "@/components/items/MarkdownContent";
import { useEditorPreferences } from "@/components/settings/EditorPreferencesProvider";
import {
  CODE_EDITOR_EDIT_MIN_HEIGHT,
  CODE_EDITOR_MIN_HEIGHT,
  clampEditorHeight,
  editorLineHeight,
  monacoLanguage,
} from "@/lib/code-editor";
import { EDITOR_THEMES } from "@/lib/constants/editor-preferences";
import { EDITOR_THEME_DATA, monacoThemeId } from "@/lib/editor-themes";
import { useCodeExplanation, type CodeView } from "@/hooks/use-code-explanation";
import { cn } from "@/lib/utils";

// Monaco loads from jsDelivr at runtime instead of being bundled. Keep this in step with the
// `monaco-editor` version in package.json, which only provides the types.
const MONACO_VERSION = "0.58.0";
loader.config({ paths: { vs: `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs` } });

const VERTICAL_PADDING = 12;

// Tab indents in edit mode, so keyboard users need Monaco's toggle to leave the editor
export const CODE_EDITOR_KEYBOARD_HINT = "Tab indents. Press Ctrl+M (Ctrl+Shift+M on Mac) to move focus with Tab.";

// Every theme the user can pick, so switching it on /settings needs no new definition
const defineThemes: BeforeMount = (monaco) => {
  for (const theme of EDITOR_THEMES) monaco.editor.defineTheme(monacoThemeId(theme), EDITOR_THEME_DATA[theme]);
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
  // A saved item's id: adds the AI Explain button and Code / Explain tabs (the item drawer only)
  explainItemId?: string;
}

const VIEWS: { id: CodeView; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "explain", label: "Explain" },
];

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
  explainItemId,
}: CodeEditorProps) {
  const languageLabel = language?.trim() || "plain text";
  const { explanation, view, setView, isPending, explain } = useCodeExplanation(explainItemId);
  const tabRefs = useRef<Record<CodeView, HTMLButtonElement | null>>({ code: null, explain: null });
  const baseId = useId();
  // Tabs only once there is an explanation to switch to
  const hasTabs = explanation !== null;
  const showExplanation = hasTabs && view === "explain";
  const panelId = (which: CodeView) => `${baseId}-${which}-panel`;
  const tabId = (which: CodeView) => `${baseId}-${which}-tab`;

  // Arrow keys move between the two tabs, as in the WAI-ARIA tabs pattern
  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next: CodeView = view === "code" ? "explain" : "code";
    setView(next);
    tabRefs.current[next]?.focus();
  }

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
        {hasTabs && (
          <div role="tablist" aria-label={`${ariaLabel} view`} className="flex gap-1">
            {VIEWS.map(({ id: which, label }) => (
              <button
                key={which}
                ref={(element) => {
                  tabRefs.current[which] = element;
                }}
                type="button"
                role="tab"
                id={tabId(which)}
                aria-selected={view === which}
                aria-controls={panelId(which)}
                tabIndex={view === which ? 0 : -1}
                onClick={() => setView(which)}
                onKeyDown={handleTabKeyDown}
                className={cn(
                  "rounded-md px-2 py-0.5 text-[13px] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
                  view === which && "bg-white/10 text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <span className="ml-auto font-mono text-[13px] text-muted-foreground">{languageLabel}</span>
        {explainItemId && (
          <ExplainCodeButton
            isPending={isPending}
            hasExplanation={hasTabs}
            disabled={value.trim() === ""}
            onExplain={explain}
          />
        )}
        <CopyIconButton
          text={showExplanation ? explanation : value}
          idleLabel={showExplanation ? "Copy explanation" : "Copy code"}
          disabled={value === ""}
        />
      </div>

      <div
        id={hasTabs ? panelId("code") : undefined}
        role={hasTabs ? "tabpanel" : undefined}
        aria-labelledby={hasTabs ? tabId("code") : undefined}
        hidden={showExplanation}
      >
        {/* Until the user's editor settings arrive, the plain fallback at its usual size */}
        <Suspense fallback={<div className={readOnly ? "max-h-[400px] overflow-auto" : "h-[120px]"}>{fallback}</div>}>
          <MonacoEditor
            value={value}
            language={language}
            readOnly={readOnly}
            ariaLabel={ariaLabel}
            fallback={fallback}
            onChange={handleChange}
          />
        </Suspense>
      </div>

      {hasTabs && (
        <div
          id={panelId("explain")}
          role="tabpanel"
          aria-labelledby={tabId("explain")}
          hidden={!showExplanation}
          // Scrollable, so keyboard users can reach it
          tabIndex={0}
          className="max-h-[400px] overflow-auto [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <MarkdownContent>{explanation}</MarkdownContent>
        </div>
      )}

      {explainItemId && (
        <span role="status" className="sr-only">
          {isPending ? "Explaining the code" : hasTabs ? "Explanation ready" : ""}
        </span>
      )}
    </div>
  );
}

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
function MonacoEditor({ value, language, readOnly, ariaLabel, fallback, onChange }: MonacoEditorProps) {
  const preferences = useEditorPreferences();
  const lineHeight = editorLineHeight(preferences.fontSize);
  const minHeight = readOnly ? CODE_EDITOR_MIN_HEIGHT : CODE_EDITOR_EDIT_MIN_HEIGHT;
  // First guess from the line count; Monaco reports the real height once mounted, and again
  // whenever a font size or word wrap change moves it
  const [height, setHeight] = useState(() =>
    clampEditorHeight(value.split("\n").length * lineHeight + VERTICAL_PADDING * 2, minHeight),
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
      options={{
        readOnly,
        domReadOnly: readOnly,
        ariaLabel,
        automaticLayout: true,
        fixedOverflowWidgets: true,
        fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
        fontSize: preferences.fontSize,
        lineHeight,
        padding: { top: VERTICAL_PADDING, bottom: VERTICAL_PADDING },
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
      }}
    />
  );
}
