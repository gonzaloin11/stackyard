import { isSystemTypeSlug, type SystemTypeSlug } from "@/lib/constants/item-types";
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

export async function getItemStats(userId: string): Promise<ItemStats> {
  const [items, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { items, favoriteItems };
}

function toItemSummary({ itemType, tags, ...item }: ItemSummaryRow): ItemSummary {
  return {
    ...item,
    type: itemType.isSystem && isSystemTypeSlug(itemType.name) ? itemType.name : null,
    tags: tags.map((tag) => tag.name),
  };
}
