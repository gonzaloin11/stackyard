"use client";

import { Suspense, useId } from "react";
import { CodeExplanationPanel } from "@/components/items/CodeExplanationPanel";
import { CopyIconButton } from "@/components/items/CopyIconButton";
import { EditorTabList, editorTabIds } from "@/components/items/EditorTabList";
import { ExplainCodeButton } from "@/components/items/ExplainCodeButton";
import { MonacoEditor } from "@/components/items/MonacoEditor";
import { useCodeExplanation, type CodeView } from "@/hooks/use-code-explanation";
import { cn } from "@/lib/utils";

// Tab indents in edit mode, so keyboard users need Monaco's toggle to leave the editor
export const CODE_EDITOR_KEYBOARD_HINT = "Tab indents. Press Ctrl+M (Ctrl+Shift+M on Mac) to move focus with Tab.";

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
  const baseId = useId();
  // Tabs only once there is an explanation to switch to
  const hasTabs = explanation !== null;
  const showExplanation = hasTabs && view === "explain";
  const codeTab = editorTabIds(baseId, "code");
  const explainTab = editorTabIds(baseId, "explain");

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
          <EditorTabList tabs={VIEWS} value={view} onChange={setView} label={`${ariaLabel} view`} baseId={baseId} />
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
        id={hasTabs ? codeTab.panelId : undefined}
        role={hasTabs ? "tabpanel" : undefined}
        aria-labelledby={hasTabs ? codeTab.tabId : undefined}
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
        <CodeExplanationPanel
          id={explainTab.panelId}
          labelledBy={explainTab.tabId}
          hidden={!showExplanation}
          explanation={explanation}
        />
      )}

      {explainItemId && (
        <span role="status" className="sr-only">
          {isPending ? "Explaining the code" : hasTabs ? "Explanation ready" : ""}
        </span>
      )}
    </div>
  );
}
