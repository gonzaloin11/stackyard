"use client";

import { Check, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DescriptionSuggestionProps {
  labelId: string;
  text: string;
  // The field already has text, so accepting replaces it
  hasValue: boolean;
  onAccept: () => void;
  onDismiss: () => void;
}

// The AI's suggested description under the description field, to use or dismiss
export function DescriptionSuggestion({ labelId, text, hasValue, onAccept, onDismiss }: DescriptionSuggestionProps) {
  return (
    <div role="group" aria-labelledby={labelId} className="space-y-2 rounded-md border border-dashed bg-muted/30 p-2.5">
      <p id={labelId} className="flex items-center gap-1 text-xs text-muted-foreground">
        <Sparkles aria-hidden className="size-3" />
        AI suggestion
      </p>
      <p className="text-sm">{text}</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" variant="outline" size="xs" onClick={onAccept}>
          <Check aria-hidden className="text-emerald-500" />
          {hasValue ? "Replace description" : "Use description"}
        </Button>
        <Button type="button" variant="ghost" size="xs" onClick={onDismiss}>
          <X aria-hidden className="text-red-500" />
          Dismiss
        </Button>
      </div>
    </div>
  );
}
