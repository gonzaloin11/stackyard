"use client";

import { File, Folder } from "lucide-react";
import { CommandItem, CommandShortcut } from "@/components/ui/command";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { pluralize } from "@/lib/pluralize";
import { cn } from "@/lib/utils";
import type { CollectionOption } from "@/types/collections";
import type { SearchItem } from "@/types/items";

interface ItemResultProps {
  item: SearchItem;
  onSelect: (item: SearchItem) => void;
}

// One item in the palette: type icon, title and a one-line preview. The value is the id, since two
// items can share a title; the palette ranks results itself (src/lib/search-rank.ts).
export function ItemResult({ item, onSelect }: ItemResultProps) {
  const meta = item.type ? ITEM_TYPE_META[item.type] : null;
  const Icon = meta?.icon ?? File;
  const typeLabel = meta?.singularLabel ?? "Item";

  return (
    <CommandItem value={`item:${item.id}`} onSelect={() => onSelect(item)}>
      <Icon aria-hidden className={cn("size-4", meta?.textClass ?? "text-muted-foreground")} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{item.title}</span>
        {item.preview && <span className="truncate text-xs text-muted-foreground">{item.preview}</span>}
      </span>
      <CommandShortcut className="tracking-normal">{typeLabel}</CommandShortcut>
    </CommandItem>
  );
}

interface CollectionResultProps {
  collection: CollectionOption;
  onSelect: (collection: CollectionOption) => void;
}

export function CollectionResult({ collection, onSelect }: CollectionResultProps) {
  const count = pluralize(collection.itemCount, "item");

  return (
    <CommandItem value={`collection:${collection.id}`} onSelect={() => onSelect(collection)}>
      <Folder aria-hidden className="size-4 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate">{collection.name}</span>
      <CommandShortcut className="tracking-normal tabular-nums">{count}</CommandShortcut>
    </CommandItem>
  );
}
