import type { Prisma } from "@/generated/prisma/client";
import { isSystemTypeSlug, type SystemTypeSlug } from "@/lib/constants/item-types";
import type { ItemDetail, ItemSummary } from "@/types/items";

// Newest edit first; id breaks ties so seeded rows with equal timestamps keep a stable order
export const NEWEST_EDIT_FIRST = [{ updatedAt: "desc" }, { id: "asc" }] satisfies Prisma.ItemOrderByWithRelationInput[];
// Item listings: pinned items on top, each group newest edit first. Part of the query, so
// pagination keeps the order across pages.
export const PINNED_FIRST = [{ isPinned: "desc" }, ...NEWEST_EDIT_FIRST] satisfies Prisma.ItemOrderByWithRelationInput[];

export const itemSummarySelect = {
  id: true,
  title: true,
  description: true,
  isFavorite: true,
  isPinned: true,
  lastUsedAt: true,
  updatedAt: true,
  itemType: { select: { name: true, isSystem: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.ItemSelect;

type ItemSummaryRow = Prisma.ItemGetPayload<{ select: typeof itemSummarySelect }>;

export const itemDetailSelect = {
  ...itemSummarySelect,
  content: true,
  url: true,
  fileName: true,
  fileSize: true,
  mimeType: true,
  language: true,
  createdAt: true,
  collections: {
    select: { collection: { select: { id: true, name: true } } },
    orderBy: { collection: { name: "asc" } },
  },
} satisfies Prisma.ItemSelect;

type ItemDetailRow = Prisma.ItemGetPayload<{ select: typeof itemDetailSelect }>;

export function systemType(itemType: { name: string; isSystem: boolean }): SystemTypeSlug | null {
  return itemType.isSystem && isSystemTypeSlug(itemType.name) ? itemType.name : null;
}

export function toItemSummary({ itemType, tags, ...item }: ItemSummaryRow): ItemSummary {
  return {
    ...item,
    type: systemType(itemType),
    tags: tags.map((tag) => tag.name),
  };
}

export function toItemDetail({ collections, ...rest }: ItemDetailRow): ItemDetail {
  return {
    ...toItemSummary(rest),
    content: rest.content,
    url: rest.url,
    fileName: rest.fileName,
    fileSize: rest.fileSize,
    mimeType: rest.mimeType,
    language: rest.language,
    createdAt: rest.createdAt,
    collections: collections.map(({ collection }) => collection),
  };
}
