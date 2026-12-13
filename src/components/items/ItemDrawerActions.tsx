"use client";

import { Check, Copy, Pencil, Pin, Star, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/sheet";
import type { ItemDetail } from "@/lib/db/items";
import { cn } from "@/lib/utils";

const COPIED_RESET_MS = 2000;

type CopyStatus = "idle" | "copied" | "failed";

const COPY_LABELS: Record<CopyStatus, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Copy failed",
};

interface ItemDrawerActionsProps {
  // null while the detail loads or after it failed
  item: ItemDetail | null;
  onEdit: () => void;
  onDeleted: (id: string) => void;
  // Focus Edit on mount: set when the drawer comes back from edit mode
  focusEdit: boolean;
}

// Copy, Edit and Delete work now. Favorite and Pin show the item's state but stay disabled
// until those actions exist.
export function ItemDrawerActions({ item, onEdit, onDeleted, focusEdit }: ItemDrawerActionsProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
  }, []);

  // The same text the drawer shows: content when not empty, else the URL. Files have nothing to copy yet.
  const copyText = item?.content || item?.url || null;

  async function handleCopy() {
    if (!copyText) return;
    let status: CopyStatus;
    try {
      await navigator.clipboard.writeText(copyText);
      status = "copied";
    } catch {
      // Clipboard access denied (permissions or an insecure context): say so on the button
      status = "failed";
    }
    setCopyStatus(status);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => setCopyStatus("idle"), COPIED_RESET_MS);
  }

  const isFavorite = item?.isFavorite ?? false;
  const isPinned = item?.isPinned ?? false;

  return (
    <SheetFooter className="flex-row items-center gap-1 border-t border-border p-3">
      <Button variant="ghost" size="sm" disabled aria-pressed={isFavorite}>
        <Star aria-hidden className={cn(isFavorite && "fill-yellow-400 text-yellow-400")} />
        <ActionLabel>{isFavorite ? "Favorited" : "Favorite"}</ActionLabel>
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
