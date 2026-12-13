"use client";

import { Check, Copy } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { COPY_LABELS, useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { cn } from "@/lib/utils";

type Tab = "write" | "preview";
const TABS: { id: Tab; label: string }[] = [
  { id: "write", label: "Write" },
  { id: "preview", label: "Preview" },
];

const REMARK_PLUGINS = [remarkGfm];

// Links from user Markdown open in a new tab. react-markdown's default urlTransform already
// empties javascript: and other unsafe URLs, which then show as plain text, and raw HTML
// renders as text (no rehype-raw).
const COMPONENTS: Components = {
  a: ({ href, title, children }) =>
    href ? (
      <a href={href} title={title} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
};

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
}: MarkdownEditorProps) {
  const [tab, setTab] = useState<Tab>(readOnly ? "preview" : "write");
  const { status: copyStatus, copy } = useCopyToClipboard();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ write: null, preview: null });
  const baseId = useId();
  const panelId = (which: Tab) => `${baseId}-${which}-panel`;
  const tabId = (which: Tab) => `${baseId}-${which}-tab`;
  const showPreview = readOnly || tab === "preview";

  // Arrow keys move between the two tabs, as in the WAI-ARIA tabs pattern
  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next: Tab = tab === "write" ? "preview" : "write";
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  const preview = (
    <div
      id={readOnly ? undefined : panelId("preview")}
      role={readOnly ? undefined : "tabpanel"}
      aria-labelledby={readOnly ? undefined : tabId("preview")}
      hidden={!showPreview}
      className={cn(
        "max-h-[400px] overflow-auto [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] px-4 py-3",
        !readOnly && "min-h-[120px]",
      )}
    >
      {/* Parse only while visible, not on every keystroke in Write */}
      {!showPreview ? null : value.trim() ? (
        <div className="markdown-preview">
          <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
            {value}
          </Markdown>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing to preview.</p>
      )}
    </div>
  );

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
          <span className="px-2 py-0.5 text-xs font-medium text-muted-foreground">Preview</span>
        ) : (
          <div role="tablist" aria-label={`${ariaLabel} mode`} className="flex gap-1">
            {TABS.map(({ id: which, label }) => (
              <button
                key={which}
                ref={(element) => {
                  tabRefs.current[which] = element;
                }}
                type="button"
                role="tab"
                id={tabId(which)}
                aria-selected={tab === which}
                aria-controls={panelId(which)}
                tabIndex={tab === which ? 0 : -1}
                onClick={() => setTab(which)}
                onKeyDown={handleTabKeyDown}
                className={cn(
                  "rounded-md px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
                  tab === which && "bg-white/10 text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="ml-auto"
          onClick={() => void copy(value)}
          disabled={value === ""}
          aria-label={copyStatus === "idle" ? "Copy content" : COPY_LABELS[copyStatus]}
        >
          {copyStatus === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
        <span role="status" className="sr-only">
          {copyStatus === "idle" ? "" : COPY_LABELS[copyStatus]}
        </span>
      </div>

      {!readOnly && (
        <div id={panelId("write")} role="tabpanel" aria-labelledby={tabId("write")} hidden={showPreview}>
          <textarea
            id={id}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            maxLength={maxLength}
            spellCheck={false}
            aria-label={id ? undefined : ariaLabel}
            aria-invalid={isInvalid}
            aria-describedby={describedById}
            className="block field-sizing-content min-h-[120px] max-h-[400px] w-full resize-none [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] bg-transparent px-4 py-3 font-mono text-xs leading-[18px] text-neutral-200 outline-none"
          />
        </div>
      )}

      {preview}
    </div>
  );
}
