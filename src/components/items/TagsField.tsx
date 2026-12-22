"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { generateAutoTags } from "@/actions/ai";
import { ProAccessOnly } from "@/components/billing/ProAccessOnly";
import { AiActionButton } from "@/components/items/AiActionButton";
import { ItemFormField } from "@/components/items/ItemFormField";
import { TagSuggestionList } from "@/components/items/TagSuggestionList";
import { Input } from "@/components/ui/input";
import { useServerAction } from "@/hooks/use-server-action";
import { errorIdFor, fieldIds } from "@/lib/field-ids";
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
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [isPending, runAction] = useServerAction();
  const listRef = useRef<HTMLUListElement>(null);

  const tags = parseTagInput(value);
  const currentTags = new Set(tags.map((tag) => tag.toLowerCase()));
  // A suggestion the user typed in meanwhile is already on the item
  const visibleSuggestions = suggestions.filter((tag) => !currentTags.has(tag));
  const canSuggest = title.trim() !== "" || content.trim() !== "";
  const errorId = errorIdFor(id, error);

  function suggest() {
    runAction(() => generateAutoTags({ title, content, tags }), {
      failedMessage: SUGGEST_FAILED,
      onSuccess: (result) => {
        const next = result.data ?? [];
        setSuggestions(next);
        if (next.length === 0) {
          toast.info("No new tag suggestions for this item.");
          setAnnouncement("No new tag suggestions");
        } else {
          setAnnouncement(`${next.length} tag ${next.length === 1 ? "suggestion" : "suggestions"}`);
        }
      },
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
      <AiActionButton
        isPending={isPending}
        onClick={suggest}
        disabled={!canSuggest}
        title={canSuggest ? undefined : "Add a title or content first"}
      >
        {isPending ? "Suggesting" : "Suggest tags"}
      </AiActionButton>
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
          aria-describedby={errorId ?? fieldIds(id).hintId}
        />
      </ItemFormField>

      {visibleSuggestions.length > 0 && (
        <TagSuggestionList
          ref={listRef}
          id={id}
          tags={visibleSuggestions}
          onAccept={accept}
          onDismiss={removeSuggestion}
        />
      )}

      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
