"use client";

import { Check, X } from "lucide-react";
import type { Ref } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface TagSuggestionListProps {
  // The tags input's id, which names the list
  id: string;
  tags: string[];
  onAccept: (tag: string) => void;
  onDismiss: (tag: string) => void;
  // TagsField looks up the next chip's button here to move focus to it
  ref?: Ref<HTMLUListElement>;
}

// The AI's tag suggestions under the tags input, each with an accept and a dismiss button
export function TagSuggestionList({ id, tags, onAccept, onDismiss, ref }: TagSuggestionListProps) {
  return (
    <div className="space-y-1.5">
      <p id={`${id}-suggestions-label`} className="text-xs text-muted-foreground">
        AI suggestions
      </p>
      <ul ref={ref} aria-labelledby={`${id}-suggestions-label`} className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <li key={tag} data-tag={tag}>
            <Badge variant="outline" className="h-8 gap-0.5 pr-1 pl-2.5">
              {tag}
              {/* 24 px targets: the WCAG 2.5.8 minimum */}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="text-emerald-500 hover:text-emerald-400"
                onClick={() => onAccept(tag)}
                aria-label={`Add tag ${tag}`}
              >
                <Check aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="text-red-500 hover:text-red-400"
                onClick={() => onDismiss(tag)}
                aria-label={`Dismiss tag ${tag}`}
              >
                <X aria-hidden />
              </Button>
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
