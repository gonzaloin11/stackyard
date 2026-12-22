"use client";

import { useRef } from "react";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { OptimizedPromptSuggestion } from "@/components/items/OptimizedPromptSuggestion";
import { OptimizePromptButton } from "@/components/items/OptimizePromptButton";
import { usePromptOptimization } from "@/hooks/use-prompt-optimization";
import type { ItemDetail } from "@/types/items";

interface PromptContentProps {
  item: ItemDetail;
  content: string;
  onSaved: (item: ItemDetail) => void;
}

// A saved prompt in the item drawer: its Markdown with an Optimize button in the header, and the
// AI's suggestion under it until the user uses it or keeps the original
export function PromptContent({ item, content, onSaved }: PromptContentProps) {
  const optimizeRef = useRef<HTMLButtonElement>(null);
  // After either choice the suggestion's buttons are gone, so focus goes back to Optimize
  const { suggestion, isOptimizing, isSaving, optimize, accept, dismiss } = usePromptOptimization(item, (saved) => {
    onSaved(saved);
    optimizeRef.current?.focus();
  });

  function keepOriginal() {
    dismiss();
    optimizeRef.current?.focus();
  }

  return (
    <>
      <MarkdownEditor
        value={content}
        readOnly
        ariaLabel="Content"
        headerAction={
          <OptimizePromptButton
            buttonRef={optimizeRef}
            isPending={isOptimizing}
            disabled={isSaving}
            onOptimize={optimize}
          />
        }
      />
      {suggestion && (
        <OptimizedPromptSuggestion
          // A new answer remounts it, so focus lands on it again
          key={suggestion.id}
          suggestion={suggestion}
          isBusy={isOptimizing}
          isSaving={isSaving}
          onAccept={accept}
          onDismiss={keepOriginal}
        />
      )}
      {/* The result is announced by focus landing on the labelled suggestion, or by a toast */}
      <span role="status" className="sr-only">
        {isOptimizing ? "Optimizing the prompt" : ""}
      </span>
    </>
  );
}
