"use client";

import { MarkdownContent } from "@/components/items/MarkdownContent";

interface CodeExplanationPanelProps {
  id: string;
  labelledBy: string;
  hidden: boolean;
  explanation: string;
}

// The code editor's Explain tab: the AI's Markdown explanation, scrolling past 400px
export function CodeExplanationPanel({ id, labelledBy, hidden, explanation }: CodeExplanationPanelProps) {
  return (
    <div
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      hidden={hidden}
      // Scrollable, so keyboard users can reach it
      tabIndex={0}
      className="max-h-[400px] overflow-auto [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
    >
      <MarkdownContent>{explanation}</MarkdownContent>
    </div>
  );
}
