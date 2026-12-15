"use client";

import { Pencil, Star, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CollectionHeader } from "@/types/collections";

interface CollectionHeaderActionsProps {
  collection: CollectionHeader;
  itemCount: number;
}

// Favorite, Edit and Delete on a collection's page. Favorite shows the collection's state but
// stays disabled until that action exists.
export function CollectionHeaderActions({ collection, itemCount }: CollectionHeaderActionsProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const { isFavorite } = collection;

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button variant="ghost" size="sm" disabled aria-pressed={isFavorite}>
        <Star aria-hidden className={cn(isFavorite && "fill-yellow-400 text-yellow-400")} />
        <ActionLabel>{isFavorite ? "Favorited" : "Favorite"}</ActionLabel>
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setIsEditOpen(true)}>
        <Pencil aria-hidden />
        <ActionLabel>Edit</ActionLabel>
      </Button>
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setIsDeleteOpen(true)}>
        <Trash2 aria-hidden />
        <ActionLabel>Delete</ActionLabel>
      </Button>

      <EditCollectionDialog
        collection={collection}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        redirectTo="/collections"
      />
      <DeleteCollectionDialog
        collection={collection}
        itemCount={itemCount}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        redirectTo="/collections"
      />
    </div>
  );
}

// Icon-only on phones, beside a long collection name; screen readers keep the label
function ActionLabel({ children }: { children: ReactNode }) {
  return <span className="sr-only sm:not-sr-only">{children}</span>;
}
