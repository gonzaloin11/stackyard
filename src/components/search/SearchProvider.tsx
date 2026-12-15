"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CommandPalette } from "@/components/search/CommandPalette";
import type { SearchItem } from "@/types/items";

// The user's items for the command palette, or null when they couldn't be loaded
export type SearchItemsPromise = Promise<SearchItem[] | null>;

interface SearchContextValue {
  openSearch: () => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

export function useSearch(): SearchContextValue {
  const context = useContext(SearchContext);
  if (!context) throw new Error("useSearch must be used inside SearchProvider");
  return context;
}

// Another modal is open (New item, New collection, a confirmation): the shortcut leaves it alone
// rather than stacking the palette on top. The item drawer is a sheet, so it doesn't count.
const OTHER_MODAL_SELECTOR = '[data-slot="dialog-content"], [data-slot="alert-dialog-content"]';

interface SearchProviderProps {
  // Started by AppShell without awaiting, so nothing waits on the query until the palette reads it
  items: SearchItemsPromise;
  children: ReactNode;
}

// Owns the one command palette: ⌘K / Ctrl+K toggles it from anywhere, and the top bar's search
// button opens it. Must sit inside ItemDrawerProvider and CollectionOptionsProvider.
export function SearchProvider({ items, children }: SearchProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  // Where focus was when the palette opened (the search button, or the page under the shortcut).
  // The palette has no Base UI trigger, so Esc would otherwise leave focus on the body.
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const openSearch = useCallback(() => {
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIsOpen(true);
  }, []);

  // The provider outlives page changes, so a route change (browser Back) closes the palette.
  // Adjusted during render, as in ItemDrawerProvider.
  const pathname = usePathname();
  const [palettePathname, setPalettePathname] = useState(pathname);
  if (pathname !== palettePathname) {
    setPalettePathname(pathname);
    setIsOpen(false);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Chrome's autofill fires keydown events with no key at all
      if (typeof event.key !== "string" || event.key.toLowerCase() !== "k") return;
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.altKey || event.shiftKey || event.repeat) return;
      // A focused code editor uses Ctrl+K itself (Monaco's chords)
      if (event.defaultPrevented) return;
      if (!isOpen && document.querySelector(OTHER_MODAL_SELECTOR)) return;
      // Also stops the browser's own Ctrl+K (search from the address bar)
      event.preventDefault();
      if (isOpen) setIsOpen(false);
      else openSearch();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, openSearch]);

  const value = useMemo(() => ({ openSearch }), [openSearch]);

  return (
    <SearchContext value={value}>
      {children}
      <CommandPalette open={isOpen} onOpenChange={setIsOpen} items={items} returnFocusRef={returnFocusRef} />
    </SearchContext>
  );
}
