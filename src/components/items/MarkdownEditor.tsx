"use client";

import { useId, useState, type ReactNode } from "react";
import { CopyIconButton } from "@/components/items/CopyIconButton";
import { EditorTabList, editorTabIds } from "@/components/items/EditorTabList";
import { MarkdownPreviewPanel } from "@/components/items/MarkdownPreviewPanel";
import { cn } from "@/lib/utils";

type Tab = "write" | "preview";
const TABS: { id: Tab; label: string }[] = [
  { id: "write", label: "Write" },
  { id: "preview", label: "Preview" },
];

interface MarkdownEditorProps {
  value: string;
  // Display mode when true (Preview only); edit mode needs onChange
  readOnly?: boolean;
  onChange?: (value: string) => void;
  maxLength?: number;
  // The textarea's id, so the field label can point at it, and the error/hint it belongs to
  id?: string;
  ariaLabel: string;
  describedById?: string;
  isInvalid?: boolean;
  // A button for the header, before Copy (the drawer's Optimize for prompts)
  headerAction?: ReactNode;
}

// Markdown for notes and prompts: Write and Preview tabs and a copy button in the header.
// Styled like CodeEditor; grows with its content up to 400px, then scrolls.
export function MarkdownEditor({
  value,
  readOnly = false,
  onChange,
  maxLength,
  id,
  ariaLabel,
  describedById,
  isInvalid = false,
  headerAction,
}: MarkdownEditorProps) {
  const [tab, setTab] = useState<Tab>(readOnly ? "preview" : "write");
  const baseId = useId();
  const writeTab = editorTabIds(baseId, "write");
  const previewTab = editorTabIds(baseId, "preview");
  const showPreview = readOnly || tab === "preview";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-[#0a0a0a]",
        !readOnly && "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        isInvalid && "border-destructive ring-3 ring-destructive/20",
      )}
    >
      <div className="flex items-center gap-1 border-b border-border bg-neutral-900 px-3 py-1.5">
        {readOnly ? (
          <span className="px-2 py-0.5 text-[13px] font-medium text-muted-foreground">Preview</span>
        ) : (
          <EditorTabList tabs={TABS} value={tab} onChange={setTab} label={`${ariaLabel} mode`} baseId={baseId} />
        )}
        <div className="ml-auto flex items-center gap-1">
          {headerAction}
          <CopyIconButton text={value} idleLabel="Copy content" disabled={value === ""} />
        </div>
      </div>

      {!readOnly && (
        <div id={writeTab.panelId} role="tabpanel" aria-labelledby={writeTab.tabId} hidden={showPreview}>
          <textarea
            id={id}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            maxLength={maxLength}
            spellCheck={false}
            aria-label={id ? undefined : ariaLabel}
            aria-invalid={isInvalid}
            aria-describedby={describedById}
            className="block field-sizing-content min-h-[120px] max-h-[400px] w-full resize-none [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] bg-transparent px-4 py-3 text-[15px] leading-[1.65] text-neutral-200 outline-none"
          />
        </div>
      )}

      <MarkdownPreviewPanel
        readOnly={readOnly}
        showPreview={showPreview}
        value={value}
        id={previewTab.panelId}
        labelledBy={previewTab.tabId}
      />
    </div>
  );
}
