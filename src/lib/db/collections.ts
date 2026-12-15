import { cache } from "react";
import { isSystemTypeSlug, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import { prisma } from "@/lib/prisma";
import type { CreateCollectionInput } from "@/lib/validations/collections";

const RECENT_COLLECTIONS_LIMIT = 6;

export interface CollectionSummary {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
  itemCount: number;
  // Types present in the collection, most-used first. The first one colors the card.
  types: SystemTypeSlug[];
}

export interface CollectionLink {
  id: string;
  name: string;
}

export interface CollectionStats {
  collections: number;
  favoriteCollections: number;
}

// Cached per request: the dashboard and the sidebar both ask for it on /dashboard,
// so callers that need fewer slice the default list instead of passing a smaller limit.
export const getRecentCollections = cache(async function getRecentCollections(
  userId: string,
  limit = RECENT_COLLECTIONS_LIMIT,
): Promise<CollectionSummary[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    // id breaks ties so seeded rows with equal timestamps keep a stable order
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: limit,
    select: {
      id: true,
      name: true,
      description: true,
      isFavorite: true,
      // Counts every join row, custom types included
      _count: { select: { items: true } },
      // Only system types rank: custom types have no icon or color yet
      items: {
        where: { item: { itemType: { isSystem: true } } },
        select: { item: { select: { itemType: { select: { name: true } } } } },
      },
    },
  });

  return collections.map(({ _count, items, ...collection }) => ({
    ...collection,
    itemCount: _count.items,
    types: rankTypes(items.map(({ item }) => item.itemType.name)),
  }));
});

export async function getFavoriteCollections(userId: string): Promise<CollectionLink[]> {
  return prisma.collection.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true },
  });
}

export async function getCollectionStats(userId: string): Promise<CollectionStats> {
  const [collections, favoriteCollections] = await Promise.all([
    prisma.collection.count({ where: { userId } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
  ]);

  return { collections, favoriteCollections };
}

// Throws Prisma's P2002 when the user already has a collection with this name
export async function createCollection(userId: string, input: CreateCollectionInput): Promise<CollectionLink> {
  return prisma.collection.create({
    data: { userId, name: input.name, description: input.description },
    select: { id: true, name: true },
  });
}

// Distinct system types ordered by item count; ties keep the sidebar's type order.
// Callers pass system type names only: custom types have no icon or color yet.
function rankTypes(typeNames: string[]): SystemTypeSlug[] {
  const counts = new Map<SystemTypeSlug, number>();
  for (const name of typeNames) {
    if (isSystemTypeSlug(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort(
      ([a, countA], [b, countB]) =>
        countB - countA || SYSTEM_TYPE_SLUGS.indexOf(a) - SYSTEM_TYPE_SLUGS.indexOf(b),
    )
    .map(([slug]) => slug);
}
