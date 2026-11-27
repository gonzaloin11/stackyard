// Dashboard selectors over the mock data. Swap for Prisma queries once the database exists.
import { ITEM_TYPE_META, isSystemTypeSlug, type ItemTypeMeta } from "@/lib/constants/item-types";
import { collections, items, itemTypes, type MockCollection, type MockItem } from "@/lib/mock-data";

const RECENT_ITEMS_LIMIT = 10;
const RECENT_COLLECTIONS_LIMIT = 6;

export interface DashboardStats {
  items: number;
  collections: number;
  favoriteItems: number;
  favoriteCollections: number;
}

export interface CollectionSummary extends MockCollection {
  itemCount: number;
}

export function getDashboardStats(): DashboardStats {
  return {
    items: items.length,
    collections: collections.length,
    favoriteItems: items.filter((item) => item.isFavorite).length,
    favoriteCollections: collections.filter((collection) => collection.isFavorite).length,
  };
}

export function getRecentCollections(): CollectionSummary[] {
  return [...collections]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, RECENT_COLLECTIONS_LIMIT)
    .map((collection) => ({
      ...collection,
      itemCount: items.filter((item) => item.collectionIds.includes(collection.id)).length,
    }));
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
