import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import {
  COLLECTION_TYPE_SAMPLE,
  COLLECTIONS_PER_PAGE,
  DASHBOARD_COLLECTIONS_LIMIT,
  FAVORITES_LIMIT,
} from "@/lib/constants/pagination";
import { isSystemTypeSlug, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import { assertCanCreateCollection } from "@/lib/db/usage-limits";
import { paginate, type Page } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import type { CreateCollectionInput, UpdateCollectionInput } from "@/lib/validations/collections";
import type { CollectionHeader, CollectionOption, FavoriteCollection } from "@/types/collections";

export type { CollectionHeader };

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

const collectionSummarySelect = {
  id: true,
  name: true,
  description: true,
  isFavorite: true,
  // Counts every join row, custom types included
  _count: { select: { items: true } },
  // Only system types rank: custom types have no icon or color yet. A sample of the newest links,
  // by when they were added, so editing an item doesn't change a collection's colors.
  items: {
    where: { item: { itemType: { isSystem: true } } },
    orderBy: { addedAt: "desc" },
    take: COLLECTION_TYPE_SAMPLE,
    select: { item: { select: { itemType: { select: { name: true } } } } },
  },
} satisfies Prisma.CollectionSelect;

type CollectionSummaryRow = Prisma.CollectionGetPayload<{ select: typeof collectionSummarySelect }>;

// id breaks ties so seeded rows with equal timestamps keep a stable order
const NEWEST_EDIT_FIRST = [{ updatedAt: "desc" }, { id: "asc" }] satisfies Prisma.CollectionOrderByWithRelationInput[];

// Cached per request: the dashboard and the sidebar both ask for it on /dashboard,
// so callers that need fewer slice the default list instead of passing a smaller limit.
export const getRecentCollections = cache(async function getRecentCollections(
  userId: string,
  limit = DASHBOARD_COLLECTIONS_LIMIT,
): Promise<CollectionSummary[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: NEWEST_EDIT_FIRST,
    take: limit,
    select: collectionSummarySelect,
  });

  return collections.map(toCollectionSummary);
});

// One page of the user's collections for /collections, newest edit first, with the total
export async function getCollections(userId: string, page = 1): Promise<Page<CollectionSummary>> {
  const where = { userId } satisfies Prisma.CollectionWhereInput;

  return paginate(page, COLLECTIONS_PER_PAGE, () => prisma.collection.count({ where }), async (skip, take) => {
    const collections = await prisma.collection.findMany({
      where,
      orderBy: NEWEST_EDIT_FIRST,
      skip,
      take,
      select: collectionSummarySelect,
    });

    return collections.map(toCollectionSummary);
  });
}

// One of the user's collections for its page header; null when it doesn't exist or isn't theirs
export async function getCollection(userId: string, id: string): Promise<CollectionHeader | null> {
  return prisma.collection.findFirst({
    where: { id, userId },
    select: { id: true, name: true, description: true, isFavorite: true },
  });
}

export async function getFavoriteCollections(userId: string): Promise<CollectionLink[]> {
  return prisma.collection.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true },
  });
}

// The favorites page's collections, newest edit first, with item counts. updatedAt stands in for
// when the collection was favorited.
export async function getFavoriteCollectionList(userId: string): Promise<FavoriteCollection[]> {
  const collections = await prisma.collection.findMany({
    where: { userId, isFavorite: true },
    orderBy: NEWEST_EDIT_FIRST,
    take: FAVORITES_LIMIT,
    select: { id: true, name: true, updatedAt: true, _count: { select: { items: true } } },
  });

  return collections.map(({ _count, ...collection }) => ({ ...collection, itemCount: _count.items }));
}

// Cached per request: the app shell (a Free user's plan usage) and the dashboard, profile and
// settings pages all ask for it.
export const getCollectionStats = cache(async function getCollectionStats(userId: string): Promise<CollectionStats> {
  const [collections, favoriteCollections] = await Promise.all([
    prisma.collection.count({ where: { userId } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
  ]);

  return { collections, favoriteCollections };
});

// Throws Prisma's P2002 when the user already has a collection with this name, and PlanLimitError
// when a Free user is at the collection limit. Serializable, so two parallel creates can't both
// pass the count.
export async function createCollection(userId: string, input: CreateCollectionInput): Promise<CollectionLink> {
  return prisma.$transaction(
    async (tx) => {
      await assertCanCreateCollection(tx, userId);
      return tx.collection.create({
        data: { userId, name: input.name, description: input.description },
        select: { id: true, name: true },
      });
    },
    { isolationLevel: "Serializable" },
  );
}

// Updates one of the user's collections and returns its new name and description; null when it
// doesn't exist or isn't theirs. Throws Prisma's P2002 when the user already has a collection
// with the new name.
export async function updateCollection(
  userId: string,
  id: string,
  input: UpdateCollectionInput,
): Promise<CollectionLink | null> {
  // Scoped by userId in the same statement, so another user's collection is never touched
  const { count } = await prisma.collection.updateMany({
    where: { id, userId },
    data: { name: input.name, description: input.description },
  });
  return count > 0 ? { id, name: input.name } : null;
}

// Deletes one of the user's collections; false when it doesn't exist or isn't theirs. Its
// ItemCollection rows cascade in the database, so items leave the collection but are kept.
export async function deleteCollection(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.collection.deleteMany({ where: { id, userId } });
  return count > 0;
}

// Stars or unstars one of the user's collections; false when it doesn't exist or isn't theirs.
// Keeps updatedAt as setItemFavorite does, so starring doesn't reorder newest-edit lists.
export async function setCollectionFavorite(userId: string, id: string, isFavorite: boolean): Promise<boolean> {
  const collection = await prisma.collection.findFirst({ where: { id, userId }, select: { updatedAt: true } });
  if (!collection) return false;

  const { updatedAt } = collection;
  const kept = await prisma.collection.updateMany({
    where: { id, userId, updatedAt },
    data: { isFavorite, updatedAt },
  });
  if (kept.count > 0) return true;

  const { count } = await prisma.collection.updateMany({ where: { id, userId }, data: { isFavorite } });
  return count > 0;
}

// Every collection of the user for the item forms' picker, by name. Free users hold at most 3.
// Cached per request, like the other queries the app shell and pages share.
export const getCollectionOptions = cache(async function getCollectionOptions(
  userId: string,
): Promise<CollectionOption[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, _count: { select: { items: true } } },
  });

  return collections.map(({ _count, ...collection }) => ({ ...collection, itemCount: _count.items }));
});

// One of the ids is not one of the user's collections: another user's, deleted, or made up
export class CollectionNotFoundError extends Error {
  constructor() {
    super("A collection to link is missing or not the user's");
    this.name = "CollectionNotFoundError";
  }
}

// Throws CollectionNotFoundError unless every id (deduplicated by the caller) is one of the
// user's collections. Run it inside the transaction that links them, so the whole save rolls back.
export async function assertOwnCollections(
  tx: Pick<Prisma.TransactionClient, "collection">,
  userId: string,
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  const owned = await tx.collection.count({ where: { id: { in: ids }, userId } });
  if (owned !== ids.length) throw new CollectionNotFoundError();
}

function toCollectionSummary({ _count, items, ...collection }: CollectionSummaryRow): CollectionSummary {
  return {
    ...collection,
    itemCount: _count.items,
    types: rankTypes(items.map(({ item }) => item.itemType.name)),
  };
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
