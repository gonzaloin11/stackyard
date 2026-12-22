"use client";

import { File } from "lucide-react";
import { useState } from "react";
import { ItemDetailBody } from "@/components/items/ItemDetailBody";
import { ItemDetailError, ItemDetailSkeleton } from "@/components/items/ItemDetailStatus";
import { ItemDrawerActions } from "@/components/items/ItemDrawerActions";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import type { ItemDetailState } from "@/lib/fetch-item-detail";
import { cn } from "@/lib/utils";
import type { ItemDetail, ItemFlags, ItemSummary } from "@/types/items";

interface ItemDrawerProps {
  // Card data, shown at once while the detail loads
  summary: ItemSummary;
  detail: ItemDetailState;
  onRetry: () => void;
  onSaved: (item: ItemDetail) => void;
  onFlagsSaved: (id: string, flags: Partial<ItemFlags>) => void;
  onDeleted: (id: string) => void;
  onDirtyChange: (isDirty: boolean) => void;
}

export function ItemDrawer({
  summary,
  detail,
  onRetry,
  onSaved,
  onFlagsSaved,
  onDeleted,
  onDirtyChange,
}: ItemDrawerProps) {
  const [isEditing, setIsEditing] = useState(false);
  // After leaving edit mode, focus goes back to the Edit button instead of the page
  const [hasEdited, setHasEdited] = useState(false);
  const item = detail.status === "loaded" ? detail.item : null;
  const view = item ?? summary;
  // Custom types have no icon or color yet: they fall back to a neutral look
  const meta = view.type ? ITEM_TYPE_META[view.type] : undefined;
  const Icon = meta?.icon ?? File;

  return (
    <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg data-[side=right]:lg:max-w-xl">
      <SheetHeader className="gap-2 border-b border-border p-6 pr-12">
        <p className={cn("flex items-center gap-1.5 text-[13px] font-medium", meta?.textClass ?? "text-muted-foreground")}>
          <Icon aria-hidden className="size-3.5" />
          {meta?.singularLabel ?? "Item"}
        </p>
        <SheetTitle className="text-xl font-semibold break-words">{view.title}</SheetTitle>
        {view.description && <SheetDescription>{view.description}</SheetDescription>}
      </SheetHeader>

      {isEditing && item ? (
        <ItemEditForm
          // A save that lands while the form is open (an accepted AI prompt) restarts it from the
          // saved values, so saving the form can't put the old text back
          key={item.updatedAt.getTime()}
          item={item}
          onCancel={() => {
            setIsEditing(false);
            setHasEdited(true);
            onDirtyChange(false);
          }}
          onSaved={(saved) => {
            setIsEditing(false);
            setHasEdited(true);
            onSaved(saved);
          }}
          onDirtyChange={onDirtyChange}
        />
      ) : (
        <>
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {detail.status === "loading" && <ItemDetailSkeleton />}
            {detail.status === "error" && <ItemDetailError message={detail.message} onRetry={onRetry} />}
            {item && <ItemDetailBody item={item} onSaved={onSaved} />}
          </div>

          <ItemDrawerActions
            key={summary.id}
            item={item}
            onEdit={() => setIsEditing(true)}
            onFlagsSaved={onFlagsSaved}
            onDeleted={onDeleted}
            focusEdit={hasEdited}
          />
        </>
      )}
    </SheetContent>
  );
}
