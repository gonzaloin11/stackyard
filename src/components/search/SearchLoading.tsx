"use client";

import { Command as CommandPrimitive } from "cmdk";

// The palette's list while SearchProvider loads the items for the first time
export function SearchLoading() {
  return (
    <CommandPrimitive.Loading label="Loading your stash" className="py-6 text-center text-sm text-muted-foreground">
      Loading your stash...
    </CommandPrimitive.Loading>
  );
}
