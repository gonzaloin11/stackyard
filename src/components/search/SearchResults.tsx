"use client";

import { useCommandState } from "cmdk";
import { use } from "react";
import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
import { CollectionResult, ItemResult } from "@/components/search/SearchResult";
import { CommandEmpty, CommandGroup } from "@/components/ui/command";
import { itemSearchFields, rankResults } from "@/lib/search-rank";
import type { CollectionOption } from "@/types/collections";
import type { SearchItem } from "@/types/items";

interface SearchResultsProps {
  items: SearchItem[];
  loadError: string | null;
  onSelectItem: (item: SearchItem) => void;
  onSelectCollection: (collection: CollectionOption) => void;
}

// The ranked items and collections for the current query, the group with the best match first
export function SearchResults({ items, loadError, onSelectItem, onSelectCollection }: SearchResultsProps) {
  const collections = use(useCollectionOptions());
  const search = useCommandState((state) => state.search);
  const failed = loadError !== null || collections === null;

  const rankedItems = rankResults(items, search, itemSearchFields);
  const rankedCollections = rankResults(collections ?? [], search, (collection) => ({ title: collection.name }));
  // The group holding the best match comes first, so its top result is the one Enter picks
  const collectionsFirst = (rankedCollections[0]?.score ?? 0) > (rankedItems[0]?.score ?? 0);

  const itemGroup = rankedItems.length > 0 && (
    <CommandGroup heading="Items">
      {rankedItems.map(({ result }) => (
        <ItemResult key={result.id} item={result} onSelect={onSelectItem} />
      ))}
    </CommandGroup>
  );
  const collectionGroup = rankedCollections.length > 0 && (
    <CommandGroup heading="Collections">
      {rankedCollections.map(({ result }) => (
        <CollectionResult key={result.id} collection={result} onSelect={onSelectCollection} />
      ))}
    </CommandGroup>
  );

  return (
    <>
      <EmptyMessage isStashEmpty={!failed && items.length === 0 && collections.length === 0} />
      {collectionsFirst ? (
        <>
          {collectionGroup}
          {itemGroup}
        </>
      ) : (
        <>
          {itemGroup}
          {collectionGroup}
        </>
      )}
      {failed && (
        <p role="alert" className="px-3 py-4 text-center text-sm text-muted-foreground">
          {loadError ?? "Couldn't load all of your stash. Reload the page to try again."}
        </p>
      )}
    </>
  );
}

// Shown by cmdk when no result matches; an empty query only matches nothing in an empty stash
function EmptyMessage({ isStashEmpty }: { isStashEmpty: boolean }) {
  const search = useCommandState((state) => state.search);
  const message =
    isStashEmpty && !search ? "Nothing to search yet. Create an item or a collection first." : "No items or collections match.";

  return <CommandEmpty className="text-muted-foreground">{message}</CommandEmpty>;
}
