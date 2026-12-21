"use client";

import { Check, Loader2, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { generateAutoTags } from "@/actions/ai";
import { ProAccessOnly } from "@/components/billing/ProAccessOnly";
import { showUpgradeToast } from "@/components/billing/upgrade-toast";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseTagInput } from "@/lib/item-fields";

const SUGGEST_FAILED = "Couldn't suggest tags. Try again.";

interface TagsFieldProps {
  id: string;
  // The tags as typed, comma-separated
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // What the AI reads to suggest tags: the form's current, possibly unsaved values
  title: string;
  content: string;
}

// "react, hooks" + "state" -> "react, hooks, state". Keeps what the user typed as it is.
function appendTag(value: string, tag: string): string {
  const typed = value.replace(/[\s,]+$/, "");
  return typed ? `${typed}, ${tag}` : tag;
}

// The item forms' tags input, with a Pro-only "Suggest tags" button that asks the AI for 3-5 tags.
// Each suggestion is accepted into the input or dismissed; nothing is saved until the form is.
export function TagsField({ id, value, onChange, error, title, content }: TagsFieldProps) {
  const router = useRouter();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [isPending, startTransition] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);

  const tags = parseTagInput(value);
  const currentTags = new Set(tags.map((tag) => tag.toLowerCase()));
  // A suggestion the user typed in meanwhile is already on the item
  const visibleSuggestions = suggestions.filter((tag) => !currentTags.has(tag));
  const canSuggest = title.trim() !== "" || content.trim() !== "";
  const errorId = error ? `${id}-error` : undefined;

  function suggest() {
    startTransition(async () => {
      let result;
      try {
        result = await generateAutoTags({ title, content, tags });
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error(SUGGEST_FAILED);
        return;
      }

      if (!result.success) {
        if (result.upgradeRequired) showUpgradeToast(result.error ?? SUGGEST_FAILED, (href) => router.push(href));
        else toast.error(result.error ?? SUGGEST_FAILED);
        return;
      }

      const next = result.data ?? [];
      setSuggestions(next);
      if (next.length === 0) {
        toast.info("No new tag suggestions for this item.");
        setAnnouncement("No new tag suggestions");
      } else {
        setAnnouncement(`${next.length} tag ${next.length === 1 ? "suggestion" : "suggestions"}`);
      }
    });
  }

  // The removed chip takes focus with it: move it to the next chip, or back to the input
  function removeSuggestion(tag: string) {
    const index = visibleSuggestions.indexOf(tag);
    const next = visibleSuggestions[index + 1] ?? visibleSuggestions[index - 1];
    const nextButton = next
      ? listRef.current?.querySelector<HTMLButtonElement>(`[data-tag="${CSS.escape(next)}"] button`)
      : null;
    if (nextButton) nextButton.focus();
    else document.getElementById(id)?.focus();
    setSuggestions((current) => current.filter((suggestion) => suggestion !== tag));
  }

  function accept(tag: string) {
    if (!currentTags.has(tag)) onChange(appendTag(value, tag));
    removeSuggestion(tag);
  }

  const suggestButton = (
    <ProAccessOnly>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className="-my-1"
        onClick={suggest}
        disabled={isPending || !canSuggest}
        aria-busy={isPending}
        title={canSuggest ? undefined : "Add a title or content first"}
      >
        {isPending ? <Loader2 aria-hidden className="animate-spin" /> : <Sparkles aria-hidden />}
        {isPending ? "Suggesting" : "Suggest tags"}
      </Button>
    </ProAccessOnly>
  );

  return (
    <div className="space-y-2">
      <ItemFormField id={id} label="Tags" hint="Separate tags with commas" error={error} labelAction={suggestButton}>
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="react, hooks"
          aria-invalid={Boolean(error)}
          aria-describedby={errorId ?? `${id}-hint`}
        />
      </ItemFormField>

      {visibleSuggestions.length > 0 && (
        <div className="space-y-1.5">
          <p id={`${id}-suggestions-label`} className="text-xs text-muted-foreground">
            AI suggestions
          </p>
          <ul ref={listRef} aria-labelledby={`${id}-suggestions-label`} className="flex flex-wrap gap-1.5">
            {visibleSuggestions.map((tag) => (
              <li key={tag} data-tag={tag}>
                <Badge variant="outline" className="h-8 gap-0.5 pr-1 pl-2.5">
                  {tag}
                  {/* 24 px targets: the WCAG 2.5.8 minimum */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="text-emerald-500 hover:text-emerald-400"
                    onClick={() => accept(tag)}
                    aria-label={`Add tag ${tag}`}
                  >
                    <Check aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="text-red-500 hover:text-red-400"
                    onClick={() => removeSuggestion(tag)}
                    aria-label={`Dismiss tag ${tag}`}
                  >
                    <X aria-hidden />
                  </Button>
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}

      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
