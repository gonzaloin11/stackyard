"use client";

import { Suspense, use } from "react";
import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface CollectionsFieldProps {
  // The label is `${id}-label`, the error `${id}-error` and the hint `${id}-hint`, as in ItemFormField
  id: string;
  value: string[];
  onChange: (collectionIds: string[]) => void;
  error?: string;
}

const EMPTY_MESSAGE = "No collections yet. Create one with New collection in the top bar.";
const FAILED_MESSAGE = "Couldn't load your collections. Reload the page to try again.";

// The item forms' Collections field: one native checkbox per collection of the user, so Tab,
// Space and screen readers work with no focus code. The list streams in from AppShell's promise
// inside its own <Suspense>, so neither form waits for it. Five rows show; more scroll in the box.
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
      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={error ? `${id}-error` : `${id}-hint`}
        className={cn(
          "max-h-47 overflow-y-auto rounded-md border border-input",
          error && "border-destructive",
        )}
      >
        <Suspense fallback={<CollectionRowsSkeleton />}>
          <CollectionRows value={value} onChange={onChange} />
        </Suspense>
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
    </div>
  );
}

interface CollectionRowsProps {
  value: string[];
  onChange: (collectionIds: string[]) => void;
}

function CollectionRows({ value, onChange }: CollectionRowsProps) {
  const options = use(useCollectionOptions());

  if (options === null || options.length === 0) {
    return <p className="px-3 py-2.5 text-sm text-muted-foreground">{options ? EMPTY_MESSAGE : FAILED_MESSAGE}</p>;
  }

  function toggle(collectionId: string, isChecked: boolean) {
    onChange(isChecked ? [...value, collectionId] : value.filter((selected) => selected !== collectionId));
  }

  return (
    <ul className="py-1">
      {options.map((option) => (
        <li key={option.id}>
          <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-primary"
              checked={value.includes(option.id)}
              onChange={(event) => toggle(option.id, event.target.checked)}
            />
            <span className="min-w-0 flex-1 truncate">{option.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {option.itemCount} {option.itemCount === 1 ? "item" : "items"}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function CollectionRowsSkeleton() {
  return (
    <div className="space-y-3 px-3 py-3" aria-busy>
      <span className="sr-only">Loading collections</span>
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} aria-hidden className="h-4 w-full" />
      ))}
    </div>
  );
}
