"use client";

import { Command as CommandPrimitive, useCommandState } from "cmdk";
import { useRouter } from "next/navigation";
import { Suspense, use, useRef, type RefObject } from "react";
import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { CollectionResult, ItemResult } from "@/components/search/SearchResult";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { itemSearchFields, rankResults } from "@/lib/search-rank";
import type { CollectionOption } from "@/types/collections";
import type { SearchItem } from "@/types/items";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The last list loaded, or null before the first load answers
  items: SearchItem[] | null;
  // Why the items couldn't be loaded, while there is no list to show
  loadError: string | null;
  // Where Esc or an outside click sends focus back to
  returnFocusRef: RefObject<HTMLElement | null>;
}

// The ⌘K palette: fuzzy search over the items SearchProvider loads on open and the collections
// AppShell streamed on load, with no request per keystroke. The dialog unmounts when closed, so
// every open starts with an empty query.
export function CommandPalette({ open, onOpenChange, items, loadError, returnFocusRef }: CommandPaletteProps) {
  const router = useRouter();
  const { openItem, confirmDiscardEdits } = useItemDrawer();
  // Picking a result moves focus to the drawer or the next page, so closing must not pull it back;
  // Esc and outside clicks return it to where it was. Reset each time the dialog opens.
  const isPickingRef = useRef(false);

  function closeAfterPick() {
    isPickingRef.current = true;
    onOpenChange(false);
  }

  function finalFocus(): HTMLElement | boolean {
    if (isPickingRef.current) return false;
    const target = returnFocusRef.current;
    return target?.isConnected ? target : true;
  }

  // openItem asks before dropping unsaved edits in an open drawer; kept, the palette stays open
  function handleSelectItem(item: SearchItem) {
    if (openItem(item)) closeAfterPick();
  }

  function handleSelectCollection(collection: CollectionOption) {
    if (!confirmDiscardEdits()) return;
    closeAfterPick();
    router.push(`/collections/${collection.id}`);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isNowOpen) => {
        if (isNowOpen) isPickingRef.current = false;
      }}
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={finalFocus}
        className="top-[12dvh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search your stash</DialogTitle>
        <DialogDescription className="sr-only">
          Search your items and collections by title, content, tags or type.
        </DialogDescription>
        {/* Filtering off: SearchResults ranks the results and orders the groups itself. Vim bindings
            off: they take Ctrl+K as "move up", so the shortcut couldn't close the palette. */}
        <Command shouldFilter={false} vimBindings={false} label="Search your stash" className="rounded-none!">
          <CommandInput placeholder="Search items and collections..." />
          <CommandList className="max-h-[min(26rem,60dvh)]">
            <Suspense fallback={<SearchLoading />}>
              {items === null && loadError === null ? (
                <SearchLoading />
              ) : (
                <SearchResults
                  items={items ?? []}
                  loadError={loadError}
                  onSelectItem={handleSelectItem}
                  onSelectCollection={handleSelectCollection}
                />
              )}
            </Suspense>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function SearchLoading() {
  return (
    <CommandPrimitive.Loading label="Loading your stash" className="py-6 text-center text-sm text-muted-foreground">
      Loading your stash...
    </CommandPrimitive.Loading>
  );
}

interface SearchResultsProps {
  items: SearchItem[];
  loadError: string | null;
  onSelectItem: (item: SearchItem) => void;
  onSelectCollection: (collection: CollectionOption) => void;
}

function SearchResults({ items, loadError, onSelectItem, onSelectCollection }: SearchResultsProps) {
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
