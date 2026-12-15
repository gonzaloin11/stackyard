"use client";

import { Search } from "lucide-react";
import { useSearch } from "@/components/search/SearchProvider";
import { useIsMac } from "@/hooks/use-is-mac";

// The top bar's search box: a button drawn as an input, since typing happens in the palette
export function SearchTrigger() {
  const { openSearch } = useSearch();
  const isMac = useIsMac();

  return (
    <button
      type="button"
      onClick={openSearch}
      aria-keyshortcuts="Control+K Meta+K"
      className="relative flex h-8 w-full min-w-0 cursor-text items-center rounded-lg border border-input bg-transparent pr-3 pl-8 sm:pr-14 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-input/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50"
    >
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
      <span className="truncate">Search your stash...</span>
      {/* Hidden until the platform is known, so Windows never shows ⌘ first; and on phones, which have no keyboard */}
      {isMac !== null && (
        <kbd
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-border px-1.5 font-mono text-xs sm:block"
        >
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      )}
    </button>
  );
}
