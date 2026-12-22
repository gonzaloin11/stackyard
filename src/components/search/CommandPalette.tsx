"use client";

import { useRouter } from "next/navigation";
import { Suspense, useRef, type RefObject } from "react";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { SearchLoading } from "@/components/search/SearchLoading";
import { SearchResults } from "@/components/search/SearchResults";
import { Command, CommandInput, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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
