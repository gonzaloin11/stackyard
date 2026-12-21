"use client";

import { Check, Loader2, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { generateDescription } from "@/actions/ai";
import { ProAccessOnly } from "@/components/billing/ProAccessOnly";
import { ItemFormField } from "@/components/items/ItemFormField";
import { AI_ACTION_CLASS } from "@/components/items/ai-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useServerAction } from "@/hooks/use-server-action";
import type { SystemTypeSlug } from "@/lib/constants/item-types";
import { ITEM_LIMITS } from "@/lib/validations/items";

const GENERATE_FAILED = "Couldn't generate a description. Try again.";
const GENERATE_LABEL = "Generate description with AI";

// What the AI reads to write the description: the form's current, possibly unsaved values, only
// the fields this type shows
export interface DescriptionSource {
  type: SystemTypeSlug | null;
  title: string;
  content: string;
  url: string;
  fileName: string;
  language: string;
}

interface DescriptionFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  source: DescriptionSource;
}

interface Suggestion {
  text: string;
  // The values it was written for: once the form changes (another type, title, content, URL or
  // file), including while the request runs, it no longer describes the item and stays hidden
  sourceKey: string;
}

function sourceKeyOf(source: DescriptionSource): string {
  return JSON.stringify(source);
}

// The item forms' description input, with a Pro-only button that asks the AI for a 1-2 sentence
// description. The answer shows as a suggestion to use or dismiss; nothing is saved until the form is.
export function DescriptionField({ id, value, onChange, error, source }: DescriptionFieldProps) {
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [isPending, runAction] = useServerAction();

  const sourceKey = sourceKeyOf(source);
  const visibleSuggestion = suggestion?.sourceKey === sourceKey ? suggestion.text : null;
  const canGenerate = [source.title, source.content, source.url, source.fileName].some((field) => field.trim() !== "");
  const errorId = error ? `${id}-error` : undefined;
  const suggestionLabelId = `${id}-suggestion-label`;

  function generate() {
    const requestedKey = sourceKey;
    runAction(() => generateDescription(source), {
      failedMessage: GENERATE_FAILED,
      onSuccess: (result) => {
        if (!result.data) return;
        setSuggestion({ text: result.data, sourceKey: requestedKey });
        setAnnouncement(`Suggested description: ${result.data}`);
      },
    });
  }

  // The suggestion's buttons go away with it, so focus returns to the description
  function close() {
    setSuggestion(null);
    setAnnouncement("");
    document.getElementById(id)?.focus();
  }

  function accept(text: string) {
    onChange(text);
    close();
  }

  const generateButton = (
    <ProAccessOnly>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        className={AI_ACTION_CLASS}
        onClick={generate}
        disabled={isPending || !canGenerate}
        aria-busy={isPending}
        title={canGenerate ? GENERATE_LABEL : "Add a title or content first"}
      >
        {isPending ? <Loader2 aria-hidden className="animate-spin" /> : <Sparkles aria-hidden />}
        {isPending ? "Generating" : "Generate"}
        {/* The visible word starts the name, so voice control users can say what they see */}
        <span className="sr-only"> description with AI</span>
      </Button>
    </ProAccessOnly>
  );

  return (
    <div className="space-y-2">
      <ItemFormField id={id} label="Description" error={error} labelAction={generateButton}>
        <Textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={ITEM_LIMITS.description}
          rows={2}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
        />
      </ItemFormField>

      {visibleSuggestion && (
        <div
          role="group"
          aria-labelledby={suggestionLabelId}
          className="space-y-2 rounded-md border border-dashed bg-muted/30 p-2.5"
        >
          <p id={suggestionLabelId} className="flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles aria-hidden className="size-3" />
            AI suggestion
          </p>
          <p className="text-sm">{visibleSuggestion}</p>
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" variant="outline" size="xs" onClick={() => accept(visibleSuggestion)}>
              <Check aria-hidden className="text-emerald-500" />
              {value.trim() ? "Replace description" : "Use description"}
            </Button>
            <Button type="button" variant="ghost" size="xs" onClick={close}>
              <X aria-hidden className="text-red-500" />
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
