"use client";

import { Suspense, use } from "react";
import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface CollectionsFieldProps {
  // The label is `${id}-label`, the error `${id}-error` and the hint `${id}-hint`, as in ItemFormField
  id: string;
  value: string[];
  onChange: (collectionIds: string[]) => void;
  error?: string;
}

const EMPTY_MESSAGE = "No collections yet. Create one with New collection in the top bar.";
const FAILED_MESSAGE = "Couldn't load your collections. Reload the page to try again.";
const VISIBLE_NAMES = 2;

// The item forms' Collections field: a multi-select dropdown (Base UI Select, multiple).
// The trigger needs the option names, so the whole Select suspends on AppShell's promise.
export function CollectionsField({ id, value, onChange, error }: CollectionsFieldProps) {
  const labelId = `${id}-label`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span id={labelId} className="text-sm leading-none font-medium">
          Collections
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">{value.length} selected</span>
      </div>
      <Suspense fallback={<CollectionsSelectSkeleton id={id} error={error} />}>
        <CollectionsSelect id={id} labelId={labelId} value={value} onChange={onChange} error={error} />
      </Suspense>
    </div>
  );
}

// Same height as the trigger plus the hint line, so nothing below moves when the list arrives
function CollectionsSelectSkeleton({ id, error }: Pick<CollectionsFieldProps, "id" | "error">) {
  return (
    <>
      <div aria-busy>
        <span className="sr-only">Loading collections</span>
        <Skeleton aria-hidden className="h-8 w-full" />
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          Optional. Pick any number.
        </p>
      )}
    </>
  );
}

interface CollectionsSelectProps extends CollectionsFieldProps {
  labelId: string;
}

function CollectionsSelect({ id, labelId, value, onChange, error }: CollectionsSelectProps) {
  const options = use(useCollectionOptions());
  const valueId = `${id}-value`;
  const isUnavailable = options === null || options.length === 0;
  const hint = options === null ? FAILED_MESSAGE : options.length === 0 ? EMPTY_MESSAGE : "Optional. Pick any number.";
  const unavailableText = options === null ? "Couldn't load" : "No collections yet";

  // Options order, not tick order: `value` grows in the order the user ticks
  const selectedNames = (options ?? []).filter((option) => value.includes(option.id)).map((option) => option.name);
  const shownNames = selectedNames.slice(0, VISIBLE_NAMES).join(", ");
  const hiddenCount = selectedNames.length - VISIBLE_NAMES;

  return (
    <>
      <Select multiple value={value} onValueChange={(next) => onChange(next)} disabled={isUnavailable}>
        <SelectTrigger
          aria-labelledby={`${labelId} ${valueId}`}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
          aria-invalid={error ? true : undefined}
          // Long names would otherwise set the trigger's minimum width and widen the dialog's form
          className="w-full [contain:inline-size]"
        >
          <span id={valueId} className="sr-only">
            {isUnavailable ? unavailableText : selectedNames.length > 0 ? selectedNames.join(", ") : "None selected"}
          </span>
          <span aria-hidden className="flex min-w-0 flex-1 items-center gap-1 text-left">
            {isUnavailable ? (
              <span className="text-muted-foreground">{unavailableText}</span>
            ) : selectedNames.length === 0 ? (
              <span className="text-muted-foreground">Choose collections</span>
            ) : (
              <>
                <span className="min-w-0 truncate">{shownNames}</span>
                {hiddenCount > 0 && <span className="shrink-0 text-muted-foreground">+{hiddenCount}</span>}
              </>
            )}
          </span>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} aria-labelledby={labelId} className="max-h-60">
          {(options ?? []).map((option) => (
            // SelectItem's text wrapper is shrink-0, so a long name would run under the check mark
            <SelectItem key={option.id} value={option.id} className="*:first:min-w-0 *:first:shrink!">
              <span className="min-w-0 flex-1 truncate">{option.name}</span>
              <span className="shrink-0 self-center text-xs text-muted-foreground tabular-nums">
                {option.itemCount} {option.itemCount === 1 ? "item" : "items"}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </>
  );
}
