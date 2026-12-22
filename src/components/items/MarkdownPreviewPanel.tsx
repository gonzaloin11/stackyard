"use client";

import { MarkdownContent } from "@/components/items/MarkdownContent";
import { cn } from "@/lib/utils";

interface MarkdownPreviewPanelProps {
  readOnly: boolean;
  showPreview: boolean;
  value: string;
  // The tab panel's id and its tab's id, in edit mode only
  id: string;
  labelledBy: string;
}

// The Markdown editor's rendered view: the Preview tab in edit mode, the only view in display mode
export function MarkdownPreviewPanel({ readOnly, showPreview, value, id, labelledBy }: MarkdownPreviewPanelProps) {
  return (
    <div
      id={readOnly ? undefined : id}
      role={readOnly ? undefined : "tabpanel"}
      aria-labelledby={readOnly ? undefined : labelledBy}
      hidden={!showPreview}
      className={cn(
        "max-h-[400px] overflow-auto [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] px-4 py-3",
        !readOnly && "min-h-[120px]",
      )}
    >
      {/* Parse only while visible, not on every keystroke in Write */}
      {!showPreview ? null : value.trim() ? (
        <MarkdownContent>{value}</MarkdownContent>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing to preview.</p>
      )}
    </div>
  );
}
