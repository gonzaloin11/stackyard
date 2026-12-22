"use client";

import { MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { toggleCollectionFavorite } from "@/actions/favorites";
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { cn } from "@/lib/utils";
import type { CollectionHeader } from "@/types/collections";

interface CollectionCardMenuProps {
  collection: CollectionHeader;
  itemCount: number;
}

// A collection card's three-dots menu: Edit, Favorite or Unfavorite, and Delete. `relative z-10`
// lifts the trigger above the card's stretched title link, so opening the menu never opens the collection. The dialogs render outside the menu, which
// unmounts its items when it closes.
export function CollectionCardMenu({ collection, itemCount }: CollectionCardMenuProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const favorite = useFavoriteToggle(collection.isFavorite, (next) => toggleCollectionFavorite(collection.id, next));

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative z-10 -mt-1 -mr-2 text-muted-foreground max-sm:size-8"
              aria-label={`Actions for ${collection.name}`}
            />
          }
        >
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={() => setIsEditOpen(true)}>
            <Pencil aria-hidden />
            Edit
          </DropdownMenuItem>
          {/* A menu item is an action, so its label names what a click does */}
          <DropdownMenuItem onClick={() => void favorite.toggle()}>
            <Star aria-hidden className={cn(favorite.isFavorite && "fill-yellow-400 text-yellow-400")} />
            {favorite.isFavorite ? "Unfavorite" : "Favorite"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setIsDeleteOpen(true)}>
            <Trash2 aria-hidden />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditCollectionDialog collection={collection} open={isEditOpen} onOpenChange={setIsEditOpen} />
      <DeleteCollectionDialog
        collection={collection}
        itemCount={itemCount}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
      />
    </>
  );
}
