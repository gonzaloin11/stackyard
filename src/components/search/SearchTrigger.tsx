"use client";

import { Search } from "lucide-react";
import { useSearch } from "@/components/search/SearchProvider";
import { Button } from "@/components/ui/button";
import { useIsMac } from "@/hooks/use-is-mac";

const SEARCH_SHORTCUTS = "Control+K Meta+K";

// The top bar's search: a magnifier button below sm, where a box would be too narrow to read, and
// from sm up a button drawn as an input, since typing happens in the palette
export function SearchTrigger() {
  const { openSearch } = useSearch();
  const isMac = useIsMac();

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={openSearch}
        aria-label="Search"
        aria-keyshortcuts={SEARCH_SHORTCUTS}
        className="size-10 sm:hidden"
      >
        <Search aria-hidden />
      </Button>
      <button
        type="button"
        onClick={openSearch}
        aria-keyshortcuts={SEARCH_SHORTCUTS}
        className="relative hidden h-8 w-full min-w-0 cursor-text items-center rounded-lg border border-input bg-transparent pr-3 pl-8 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-input/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex md:pr-14 dark:bg-input/30 dark:hover:bg-input/50"
      >
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <span className="truncate">Search your stash...</span>
        {/* Hidden until the platform is known, so Windows never shows ⌘ first; and below md, where the box is too narrow */}
        {isMac !== null && (
          <kbd
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-border px-1.5 font-mono text-xs md:block"
          >
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        )}
      </button>
    </>
  );
}
