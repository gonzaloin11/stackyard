import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

// The favorite toggles' star: filled yellow while favorited, an outline otherwise
export function FavoriteStarIcon({ isFavorite }: { isFavorite: boolean }) {
  return <Star aria-hidden className={cn(isFavorite && "fill-yellow-400 text-yellow-400")} />;
}
