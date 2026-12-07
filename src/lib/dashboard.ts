// Item selectors over the mock data. Swap for Prisma queries once items move to the database.
// Collections already come from the database: see src/lib/db/collections.ts.
import { ITEM_TYPE_META, isSystemTypeSlug, type ItemTypeMeta } from "@/lib/constants/item-types";
import type { CollectionStats } from "@/lib/db/collections";
import { items, itemTypes, type MockItem } from "@/lib/mock-data";

const RECENT_ITEMS_LIMIT = 10;

export interface ItemStats {
  items: number;
  favoriteItems: number;
}

export type DashboardStats = ItemStats & CollectionStats;

export function getItemStats(): ItemStats {
  return {
    items: items.length,
    favoriteItems: items.filter((item) => item.isFavorite).length,
  };
}

export function getPinnedItems(): MockItem[] {
  return items.filter((item) => item.isPinned);
}

// "Recently used" only counts items that were opened or copied (lastUsedAt set).
export function getRecentItems(): MockItem[] {
  return items
    .filter((item): item is MockItem & { lastUsedAt: string } => item.lastUsedAt !== null)
    .sort((a, b) => b.lastUsedAt.localeCompare(a.lastUsedAt))
    .slice(0, RECENT_ITEMS_LIMIT);
}

export function getItemTypeMeta(itemTypeId: string): ItemTypeMeta | undefined {
  const type = itemTypes.find((t) => t.id === itemTypeId);
  return type && isSystemTypeSlug(type.name) ? ITEM_TYPE_META[type.name] : undefined;
}
