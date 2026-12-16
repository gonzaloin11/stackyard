import { SYSTEM_TYPE_SLUGS } from "@/lib/constants/item-types";
import type { FavoriteCollection } from "@/types/collections";
import type { ItemSummary } from "@/types/items";

export const FAVORITES_SORTS = ["newest", "a-z", "z-a", "type"] as const;

export type FavoritesSort = (typeof FAVORITES_SORTS)[number];

export const DEFAULT_FAVORITES_SORT: FavoritesSort = "newest";

export const FAVORITES_SORT_LABELS: Record<FavoritesSort, string> = {
  newest: "Newest",
  "a-z": "A to Z",
  "z-a": "Z to A",
  type: "Type",
};

// Case-insensitive, with numbers in order ("Step 2" before "Step 10")
const titleCollator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

function isFavoritesSort(value: string): value is FavoritesSort {
  return (FAVORITES_SORTS as readonly string[]).includes(value);
}

// ?sort from the URL; anything missing or unknown is the default
export function parseFavoritesSort(value: string | string[] | undefined): FavoritesSort {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && isFavoritesSort(raw) ? raw : DEFAULT_FAVORITES_SORT;
}

// The default stays out of the URL, so /favorites is the newest-first page
export function favoritesSortHref(sort: FavoritesSort): string {
  return sort === DEFAULT_FAVORITES_SORT ? "/favorites" : `/favorites?sort=${sort}`;
}

// Custom types have no slug and go after every system type
function typeRank(type: ItemSummary["type"]): number {
  return type ? SYSTEM_TYPE_SLUGS.indexOf(type) : SYSTEM_TYPE_SLUGS.length;
}

// The lists arrive newest edit first. Sorts are stable, so equal titles and items of the same
// type keep that order. Returns a new array.
export function sortFavoriteItems(items: readonly ItemSummary[], sort: FavoritesSort): ItemSummary[] {
  const sorted = [...items];
  if (sort === "a-z") return sorted.sort((a, b) => titleCollator.compare(a.title, b.title));
  if (sort === "z-a") return sorted.sort((a, b) => titleCollator.compare(b.title, a.title));
  if (sort === "type") return sorted.sort((a, b) => typeRank(a.type) - typeRank(b.type));
  return sorted;
}

// Collections have no type, so "type" keeps them newest first
export function sortFavoriteCollections(
  collections: readonly FavoriteCollection[],
  sort: FavoritesSort,
): FavoriteCollection[] {
  const sorted = [...collections];
  if (sort === "a-z") return sorted.sort((a, b) => titleCollator.compare(a.name, b.name));
  if (sort === "z-a") return sorted.sort((a, b) => titleCollator.compare(b.name, a.name));
  return sorted;
}
