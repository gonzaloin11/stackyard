"use client";

import { useState } from "react";
import { generateDescription } from "@/actions/ai";
import { ProAccessOnly } from "@/components/billing/ProAccessOnly";
import { AiActionButton } from "@/components/items/AiActionButton";
import { DescriptionSuggestion } from "@/components/items/DescriptionSuggestion";
import { ItemFormField } from "@/components/items/ItemFormField";
import { Textarea } from "@/components/ui/textarea";
import { useServerAction } from "@/hooks/use-server-action";
import type { SystemTypeSlug } from "@/lib/constants/item-types";
import { errorIdFor } from "@/lib/field-ids";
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
  const errorId = errorIdFor(id, error);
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
      <AiActionButton
        isPending={isPending}
        onClick={generate}
        disabled={!canGenerate}
        title={canGenerate ? GENERATE_LABEL : "Add a title or content first"}
      >
        {isPending ? "Generating" : "Generate"}
        {/* The visible word starts the name, so voice control users can say what they see */}
        <span className="sr-only"> description with AI</span>
      </AiActionButton>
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
        <DescriptionSuggestion
          labelId={suggestionLabelId}
          text={visibleSuggestion}
          hasValue={value.trim() !== ""}
          onAccept={() => accept(visibleSuggestion)}
          onDismiss={close}
        />
      )}

      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
