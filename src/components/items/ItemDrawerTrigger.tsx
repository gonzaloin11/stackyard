"use client";

import type { ReactNode } from "react";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import type { ItemSummary } from "@/lib/db/items";
import { cn } from "@/lib/utils";

interface ItemDrawerTriggerProps {
  item: ItemSummary;
  // Rounding for the focus ring, to match the card or row it covers
  className?: string;
  children: ReactNode;
}

// Wraps an item's title. Its ::after stretches over the nearest positioned ancestor (the card
// or row), so the whole item opens the drawer while the button's name stays the title.
export function ItemDrawerTrigger({ item, className, children }: ItemDrawerTriggerProps) {
  const { openItem } = useItemDrawer();

  return (
    <button
      type="button"
      onClick={() => openItem(item)}
      className={cn(
        "min-w-0 cursor-pointer truncate text-left outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset",
        className
      )}
    >
      {children}
    </button>
  );
}
