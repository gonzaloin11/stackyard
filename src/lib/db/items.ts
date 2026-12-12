import { isSystemTypeSlug, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const RECENT_ITEMS_LIMIT = 10;

export interface ItemSummary {
  id: string;
  title: string;
  description: string | null;
  // null for custom types: they have no icon or color yet
  type: SystemTypeSlug | null;
  tags: string[];
  lastUsedAt: Date | null;
  updatedAt: Date;
}

export interface ItemStats {
  items: number;
  favoriteItems: number;
}

const itemSummarySelect = {
  id: true,
  title: true,
  description: true,
  lastUsedAt: true,
  updatedAt: true,
  itemType: { select: { name: true, isSystem: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.ItemSelect;

type ItemSummaryRow = Prisma.ItemGetPayload<{ select: typeof itemSummarySelect }>;

export async function getPinnedItems(userId: string): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, isPinned: true },
    // id breaks ties so seeded rows with equal timestamps keep a stable order
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: itemSummarySelect,
  });

  return items.map(toItemSummary);
}

// "Recently used" only counts items that were opened or copied (lastUsedAt set).
export async function getRecentItems(
  userId: string,
  limit = RECENT_ITEMS_LIMIT,
): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, lastUsedAt: { not: null } },
    orderBy: [{ lastUsedAt: "desc" }, { id: "asc" }],
    take: limit,
    select: itemSummarySelect,
  });

  return items.map(toItemSummary);
}

// Every item of one system type, newest edit first. Free users hold at most 50 items in total.
export async function getItemsByType(userId: string, type: SystemTypeSlug): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, itemType: { name: type, isSystem: true } },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: itemSummarySelect,
  });

  return items.map(toItemSummary);
}

export async function getItemStats(userId: string): Promise<ItemStats> {
  const [items, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { items, favoriteItems };
}

// Item count per system type, 0 for types the user has no items of. Custom types are left out.
export async function getItemCountsByType(userId: string): Promise<Record<SystemTypeSlug, number>> {
  const groups = await prisma.item.groupBy({
    by: ["itemTypeId"],
    where: { userId, itemType: { isSystem: true } },
    _count: { _all: true },
  });
  const types = await prisma.itemType.findMany({
    where: { id: { in: groups.map((group) => group.itemTypeId) } },
    select: { id: true, name: true },
  });
  const typeNames = new Map(types.map((type) => [type.id, type.name]));

  const counts = Object.fromEntries(SYSTEM_TYPE_SLUGS.map((slug) => [slug, 0])) as Record<SystemTypeSlug, number>;
  for (const group of groups) {
    const name = typeNames.get(group.itemTypeId);
    if (name && isSystemTypeSlug(name)) counts[name] += group._count._all;
  }
  return counts;
}

function toItemSummary({ itemType, tags, ...item }: ItemSummaryRow): ItemSummary {
  return {
    ...item,
    type: itemType.isSystem && isSystemTypeSlug(itemType.name) ? itemType.name : null,
    tags: tags.map((tag) => tag.name),
  };
}
