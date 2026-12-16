"use client";

import { Check, Copy, Pencil, Pin, Star, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { toggleItemFavorite } from "@/actions/favorites";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/sheet";
import { COPY_LABELS, useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { itemCopyText } from "@/lib/item-fields";
import { cn } from "@/lib/utils";
import type { ItemDetail } from "@/types/items";

interface ItemDrawerActionsProps {
  // null while the detail loads or after it failed
  item: ItemDetail | null;
  onEdit: () => void;
  // The drawer shows the saved favorite at once, without fetching the item again
  onSaved: (item: ItemDetail) => void;
  onDeleted: (id: string) => void;
  // Focus Edit on mount: set when the drawer comes back from edit mode
  focusEdit: boolean;
}

// Favorite, Copy, Edit and Delete work now. Pin shows the item's state but stays disabled
// until that action exists.
export function ItemDrawerActions({ item, onEdit, onSaved, onDeleted, focusEdit }: ItemDrawerActionsProps) {
  const { status: copyStatus, copy } = useCopyToClipboard();
  const favorite = useFavoriteToggle(
    item?.isFavorite ?? false,
    (next) => toggleItemFavorite(item?.id, next),
    (next) => {
      if (item) onSaved({ ...item, isFavorite: next });
    },
  );

  // The same text the drawer shows. Files have nothing to copy yet.
  const copyText = item ? itemCopyText(item) : null;

  function handleCopy() {
    if (copyText) void copy(copyText);
  }

  const isPinned = item?.isPinned ?? false;

  return (
    <SheetFooter className="flex-row items-center gap-1 border-t border-border p-3">
      {/* The label stays "Favorite": aria-pressed and the filled star carry the state */}
      <Button
        variant="ghost"
        size="sm"
        disabled={!item}
        aria-pressed={favorite.isFavorite}
        onClick={() => void favorite.toggle()}
      >
        <Star aria-hidden className={cn(favorite.isFavorite && "fill-yellow-400 text-yellow-400")} />
        <ActionLabel>Favorite</ActionLabel>
      </Button>
      <Button variant="ghost" size="sm" disabled aria-pressed={isPinned}>
        <Pin aria-hidden className={cn(isPinned && "fill-current")} />
        <ActionLabel>{isPinned ? "Pinned" : "Pin"}</ActionLabel>
      </Button>
      <Button variant="ghost" size="sm" disabled={!copyText} onClick={handleCopy}>
        {copyStatus === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        <ActionLabel>{COPY_LABELS[copyStatus]}</ActionLabel>
      </Button>
      <Button variant="ghost" size="sm" disabled={!item} onClick={onEdit} autoFocus={focusEdit}>
        <Pencil aria-hidden />
        <ActionLabel>Edit</ActionLabel>
      </Button>
      <DeleteItemDialog item={item} onDeleted={onDeleted}>
        <Trash2 aria-hidden />
        <ActionLabel>Delete</ActionLabel>
      </DeleteItemDialog>
      <span role="status" className="sr-only">
        {copyStatus === "idle" ? "" : COPY_LABELS[copyStatus]}
      </span>
    </SheetFooter>
  );
}

// Icon-only on phones, where five labelled buttons don't fit; screen readers keep the label
function ActionLabel({ children }: { children: ReactNode }) {
  return <span className="sr-only sm:not-sr-only">{children}</span>;
}
