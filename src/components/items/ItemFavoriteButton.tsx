"use client";

import { Star } from "lucide-react";
import { toggleItemFavorite } from "@/actions/favorites";
import { Button } from "@/components/ui/button";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { cn } from "@/lib/utils";

interface ItemFavoriteButtonProps {
  id: string;
  // Names the item in the button's label, since a list has one star per card
  title: string;
  isFavorite: boolean;
  className?: string;
}

// A card's star. It sits above the title button's ::after overlay (relative z-10), so a click
// stars the item instead of opening the drawer. The label stays the same; aria-pressed and the
// filled star carry the state.
export function ItemFavoriteButton({ id, title, isFavorite, className }: ItemFavoriteButtonProps) {
  const favorite = useFavoriteToggle(isFavorite, (next) => toggleItemFavorite(id, next));

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label={`Favorite ${title}`}
      aria-pressed={favorite.isFavorite}
      title="Favorite"
      onClick={() => void favorite.toggle()}
      className={cn("relative z-10 text-muted-foreground", className)}
    >
      <Star aria-hidden className={cn(favorite.isFavorite && "fill-yellow-400 text-yellow-400")} />
    </Button>
  );
}
