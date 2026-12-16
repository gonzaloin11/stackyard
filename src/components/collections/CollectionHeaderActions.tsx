"use client";

import { Pencil, Star, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toggleCollectionFavorite } from "@/actions/favorites";
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { Button } from "@/components/ui/button";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { cn } from "@/lib/utils";
import type { CollectionHeader } from "@/types/collections";

interface CollectionHeaderActionsProps {
  collection: CollectionHeader;
  itemCount: number;
}

// Favorite, Edit and Delete on a collection's page
export function CollectionHeaderActions({ collection, itemCount }: CollectionHeaderActionsProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const favorite = useFavoriteToggle(collection.isFavorite, (next) => toggleCollectionFavorite(collection.id, next));

  return (
    <div className="flex shrink-0 items-center gap-1">
      {/* The label stays "Favorite": aria-pressed and the filled star carry the state */}
      <Button variant="ghost" size="sm" aria-pressed={favorite.isFavorite} onClick={() => void favorite.toggle()}>
        <Star aria-hidden className={cn(favorite.isFavorite && "fill-yellow-400 text-yellow-400")} />
        <ActionLabel>Favorite</ActionLabel>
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
