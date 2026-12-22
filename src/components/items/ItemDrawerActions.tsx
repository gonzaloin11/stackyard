"use client";

import { Check, Copy, Pencil, Pin, Trash2 } from "lucide-react";
import { toggleItemFavorite } from "@/actions/favorites";
import { toggleItemPin } from "@/actions/pins";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { FavoriteStarIcon } from "@/components/shared/FavoriteStarIcon";
import { ResponsiveLabel } from "@/components/shared/ResponsiveLabel";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/sheet";
import { COPY_LABELS, useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { useOptimisticToggle } from "@/hooks/use-optimistic-toggle";
import { itemCopyText } from "@/lib/item-fields";
import { cn } from "@/lib/utils";
import type { ItemDetail, ItemFlags } from "@/types/items";

interface ItemDrawerActionsProps {
  // null while the detail loads or after it failed
  item: ItemDetail | null;
  onEdit: () => void;
  // The drawer shows the saved favorite or pin at once, without fetching the item again
  onFlagsSaved: (id: string, flags: Partial<ItemFlags>) => void;
  onDeleted: (id: string) => void;
  // Focus Edit on mount: set when the drawer comes back from edit mode
  focusEdit: boolean;
}

export function ItemDrawerActions({ item, onEdit, onFlagsSaved, onDeleted, focusEdit }: ItemDrawerActionsProps) {
  const { status: copyStatus, copy } = useCopyToClipboard();
  const favorite = useFavoriteToggle(
    item?.isFavorite ?? false,
    (next) => toggleItemFavorite(item?.id, next),
    (next) => {
      if (item) onFlagsSaved(item.id, { isFavorite: next });
    },
  );

  const pin = useOptimisticToggle(item?.isPinned ?? false, (next) => toggleItemPin(item?.id, next), {
    failedMessage: "Couldn't update the pin. Try again.",
    successMessage: (next) => (next ? "Item pinned" : "Item unpinned"),
    onSaved: (next) => {
      if (item) onFlagsSaved(item.id, { isPinned: next });
    },
  });

  // The same text the drawer shows. Files have nothing to copy yet.
  const copyText = item ? itemCopyText(item) : null;

  function handleCopy() {
    if (copyText) void copy(copyText);
  }

  return (
    <SheetFooter className="flex-row items-center gap-1 border-t border-border p-3">
      {/* The label stays "Favorite": aria-pressed and the filled star carry the state */}
      <Button
        variant="ghost"
        disabled={!item}
        aria-pressed={favorite.isFavorite}
        onClick={() => void favorite.toggle()}
      >
        <FavoriteStarIcon isFavorite={favorite.isFavorite} />
        <ResponsiveLabel>Favorite</ResponsiveLabel>
      </Button>
      {/* Same as Favorite: the label stays "Pin", aria-pressed and the filled pin carry the state */}
      <Button
        variant="ghost"
        disabled={!item}
        aria-pressed={pin.value}
        onClick={() => void pin.toggle()}
      >
        <Pin aria-hidden className={cn(pin.value && "fill-current")} />
        <ResponsiveLabel>Pin</ResponsiveLabel>
      </Button>
      <Button variant="ghost" disabled={!copyText} onClick={handleCopy}>
        {copyStatus === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        <ResponsiveLabel>{COPY_LABELS[copyStatus]}</ResponsiveLabel>
      </Button>
      <Button variant="ghost" disabled={!item} onClick={onEdit} autoFocus={focusEdit}>
        <Pencil aria-hidden />
        <ResponsiveLabel>Edit</ResponsiveLabel>
      </Button>
      <DeleteItemDialog item={item} onDeleted={onDeleted}>
        <Trash2 aria-hidden />
        <ResponsiveLabel>Delete</ResponsiveLabel>
      </DeleteItemDialog>
      <span role="status" className="sr-only">
        {copyStatus === "idle" ? "" : COPY_LABELS[copyStatus]}
      </span>
    </SheetFooter>
  );
}
