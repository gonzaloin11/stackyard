"use client";

import { Check, Loader2, Sparkles } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { MarkdownContent } from "@/components/items/MarkdownContent";
import { Button } from "@/components/ui/button";
import type { PromptSuggestion } from "@/hooks/use-prompt-optimization";

interface OptimizedPromptSuggestionProps {
  suggestion: PromptSuggestion;
  // A new answer is on its way: this one is dimmed and can't be used
  isBusy: boolean;
  isSaving: boolean;
  onAccept: () => void;
  onDismiss: () => void;
}

// The AI's rewrite of a prompt, shown under the saved one until the user decides: the improved
// prompt rendered as Markdown, what changed, and the two choices. Labelled as an AI suggestion.
export function OptimizedPromptSuggestion({
  suggestion,
  isBusy,
  isSaving,
  onAccept,
  onDismiss,
}: OptimizedPromptSuggestionProps) {
  const isLocked = isBusy || isSaving;
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);

  // Keyboard and screen reader users land on the suggestion when it appears
  useEffect(() => {
    sectionRef.current?.focus();
  }, []);

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      aria-busy={isBusy}
      className="mt-3 space-y-3 rounded-lg border border-violet-400/30 bg-violet-400/5 p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 aria-busy:opacity-60 motion-safe:transition-opacity"
    >
      <h3 id={headingId} className="flex items-center gap-1.5 text-xs font-medium text-violet-400">
        <Sparkles aria-hidden className="size-3.5" />
        AI suggestion
      </h3>

      <div
        tabIndex={0}
        role="region"
        aria-label="Improved prompt"
        className="max-h-[300px] overflow-auto rounded-md border border-border bg-[#0a0a0a] px-4 py-3 [scrollbar-color:#ffffff33_transparent] [scrollbar-width:thin] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <MarkdownContent>{suggestion.prompt}</MarkdownContent>
      </div>

      {suggestion.changes.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">What changed</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {suggestion.changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={onAccept} disabled={isLocked} focusableWhenDisabled>
          {isSaving ? <Loader2 aria-hidden className="animate-spin" /> : <Check aria-hidden />}
          {isSaving ? "Saving" : "Use improved prompt"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onDismiss} disabled={isLocked} focusableWhenDisabled>
          Keep original
        </Button>
      </div>
    </section>
  );
}
