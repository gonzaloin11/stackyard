import { cache } from "react";
import { isSystemTypeSlug, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import type { Prisma } from "@/generated/prisma/client";
import { itemCopyText, itemEditFields } from "@/lib/item-fields";
import { prisma } from "@/lib/prisma";
import type { CreateItemInput, UpdateItemInput } from "@/lib/validations/items";

const RECENT_ITEMS_LIMIT = 10;
const PINNED_ITEMS_LIMIT = 10;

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

// Everything the item drawer shows, fetched when an item is opened
export interface ItemDetail extends ItemSummary {
  content: string | null;
  url: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  language: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: Date;
  collections: { id: string; name: string }[];
}

// An item card: the summary plus the text its copy button copies (null when there is none)
export interface ItemCardSummary extends ItemSummary {
  copyText: string | null;
}

// A row of the file list: the summary plus what the row shows about the file
export interface FileItemSummary extends ItemSummary {
  fileName: string | null;
  fileSize: number | null;
  createdAt: Date;
}

// An uploaded file as an item stores it: the R2 key (never a URL), original name, size and type
export interface ItemFile {
  key: string;
  name: string;
  size: number;
  mimeType: string;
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

const itemDetailSelect = {
  ...itemSummarySelect,
  content: true,
  url: true,
  fileName: true,
  fileSize: true,
  mimeType: true,
  language: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  collections: {
    select: { collection: { select: { id: true, name: true } } },
    orderBy: { collection: { name: "asc" } },
  },
} satisfies Prisma.ItemSelect;

type ItemDetailRow = Prisma.ItemGetPayload<{ select: typeof itemDetailSelect }>;

export async function getPinnedItems(userId: string): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, isPinned: true },
    // id breaks ties so seeded rows with equal timestamps keep a stable order
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    take: PINNED_ITEMS_LIMIT,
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
// Each card can copy its item, so the text to copy comes with the list.
export async function getItemsByType(userId: string, type: SystemTypeSlug): Promise<ItemCardSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, itemType: { name: type, isSystem: true } },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: { ...itemSummarySelect, content: true, url: true },
  });

  return items.map(({ content, url, ...item }) => ({
    ...toItemSummary(item),
    copyText: itemCopyText({ content, url }),
  }));
}

// The user's file items for the file list: each summary plus the stored file's name and size
export async function getFileItems(userId: string): Promise<FileItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, itemType: { name: "file", isSystem: true } },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: { ...itemSummarySelect, fileName: true, fileSize: true, createdAt: true },
  });

  return items.map(({ fileName, fileSize, createdAt, ...item }) => ({
    ...toItemSummary(item),
    fileName,
    fileSize,
    createdAt,
  }));
}

// One of the user's items with everything the drawer shows; null when it doesn't exist or isn't theirs
export async function getItemDetail(userId: string, id: string): Promise<ItemDetail | null> {
  const item = await prisma.item.findFirst({
    where: { id, userId },
    select: itemDetailSelect,
  });
  return item ? toItemDetail(item) : null;
}

// The type and stored file of one of the user's items; null when it doesn't exist or isn't theirs
export async function getItemFile(
  userId: string,
  id: string,
): Promise<{ type: SystemTypeSlug | null; fileKey: string | null } | null> {
  const item = await prisma.item.findFirst({
    where: { id, userId },
    select: { fileKey: true, itemType: { select: { name: true, isSystem: true } } },
  });
  return item ? { type: systemType(item.itemType), fileKey: item.fileKey } : null;
}

// Whether one of the user's items points at this object, so a discarded upload never deletes a
// saved file and two items never share one. Keys start with their owner's id, so no other user's
// item can hold it.
export async function isFileKeyInUse(userId: string, fileKey: string): Promise<boolean> {
  return (await prisma.item.count({ where: { userId, fileKey } })) > 0;
}

function fileData(file: ItemFile | undefined) {
  return file && { fileKey: file.key, fileName: file.name, fileSize: file.size, mimeType: file.mimeType };
}

// Saves an edit to one of the user's items and returns it as the drawer shows it; null when it
// doesn't exist or isn't theirs. Fields the item's type doesn't use (a link's content) are left
// alone; `file`, an already verified upload, replaces a file or image item's file. Tags are
// replaced: all are disconnected, then each name is connected or created for this user. Tags no
// item uses any more are kept.
export async function updateItem(
  userId: string,
  id: string,
  input: UpdateItemInput,
  file?: ItemFile,
): Promise<ItemDetail | null> {
  const existing = await prisma.item.findFirst({
    where: { id, userId },
    select: { itemType: { select: { name: true, isSystem: true } } },
  });
  if (!existing) return null;

  const fields = itemEditFields(systemType(existing.itemType));
  const where = { id, userId };

  // Interactive, so the disconnect finishes before the connects start
  const item = await prisma.$transaction(async (tx) => {
    await tx.item.update({
      where,
      data: {
        title: input.title,
        description: input.description,
        ...(fields.content && { content: input.content }),
        ...(fields.language && { language: input.language }),
        ...(fields.url && { url: input.url }),
        ...(fields.file && fileData(file)),
        tags: { set: [] },
      },
      select: { id: true },
    });
    return tx.item.update({
      where,
      data: {
        tags: {
          connectOrCreate: input.tags.map((name) => ({
            where: { userId_name: { userId, name } },
            create: { name, userId },
          })),
        },
      },
      select: itemDetailSelect,
    });
  });

  return toItemDetail(item);
}

// Creates an item of a system type for the user and returns it as the drawer shows it. The type
// is looked up by name, never taken as an id from the client. Fields the type doesn't use (a
// link's content) are not written; `file`, an already verified upload, is stored for file and
// image items. Each tag name is connected or created for this user.
export async function createItem(userId: string, input: CreateItemInput, file?: ItemFile): Promise<ItemDetail> {
  const itemType = await prisma.itemType.findFirst({
    where: { name: input.type, isSystem: true, userId: null },
    select: { id: true },
  });
  if (!itemType) throw new Error(`System item type "${input.type}" is missing; run the seed`);

  const fields = itemEditFields(input.type);
  const item = await prisma.item.create({
    data: {
      userId,
      itemTypeId: itemType.id,
      title: input.title,
      description: input.description,
      ...(fields.content && { content: input.content }),
      ...(fields.language && { language: input.language }),
      ...(fields.url && { url: input.url }),
      ...(fields.file && fileData(file)),
      tags: {
        connectOrCreate: input.tags.map((name) => ({
          where: { userId_name: { userId, name } },
          create: { name, userId },
        })),
      },
    },
    select: itemDetailSelect,
  });

  return toItemDetail(item);
}

// Deletes one of the user's items and returns the R2 key of its file, if any, for the caller to
// delete; null when it doesn't exist or isn't theirs. deleteMany keeps the owner check in the
// delete statement itself. Collection links cascade; tags are kept.
export async function deleteItem(userId: string, id: string): Promise<{ fileKey: string | null } | null> {
  const item = await prisma.item.findFirst({ where: { id, userId }, select: { fileKey: true } });
  if (!item) return null;

  const { count } = await prisma.item.deleteMany({ where: { id, userId } });
  return count > 0 ? { fileKey: item.fileKey } : null;
}

export async function getItemStats(userId: string): Promise<ItemStats> {
  const [items, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { items, favoriteItems };
}

// Item count per system type, 0 for types the user has no items of. Custom types are left out.
// Cached per request: the sidebar and the profile page both ask for it on /profile.
export const getItemCountsByType = cache(async function getItemCountsByType(
  userId: string,
): Promise<Record<SystemTypeSlug, number>> {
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
});

function systemType(itemType: { name: string; isSystem: boolean }): SystemTypeSlug | null {
  return itemType.isSystem && isSystemTypeSlug(itemType.name) ? itemType.name : null;
}

function toItemSummary({ itemType, tags, ...item }: ItemSummaryRow): ItemSummary {
  return {
    ...item,
    type: systemType(itemType),
    tags: tags.map((tag) => tag.name),
  };
}

function toItemDetail({ collections, ...rest }: ItemDetailRow): ItemDetail {
  return {
    ...toItemSummary(rest),
    content: rest.content,
    url: rest.url,
    fileName: rest.fileName,
    fileSize: rest.fileSize,
    mimeType: rest.mimeType,
    language: rest.language,
    isFavorite: rest.isFavorite,
    isPinned: rest.isPinned,
    createdAt: rest.createdAt,
    collections: collections.map(({ collection }) => collection),
  };
}
