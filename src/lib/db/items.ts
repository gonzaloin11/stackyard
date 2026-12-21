import { cache } from "react";
import { DASHBOARD_RECENT_ITEMS_LIMIT, FAVORITES_LIMIT, ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { isSystemTypeSlug, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import type { Prisma } from "@/generated/prisma/client";
import { assertOwnCollections } from "@/lib/db/collections";
import { assertCanCreateItem } from "@/lib/db/usage-limits";
import { itemCopyText, itemEditFields, itemSearchPreview, type ItemEditFields } from "@/lib/item-fields";
import { paginate, type Page } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import type { CreateItemInput, UpdateItemInput } from "@/lib/validations/items";
import type {
  CollectionItem,
  FileItemSummary,
  ItemCardSummary,
  ItemDetail,
  ItemFile,
  ItemStats,
  ItemSummary,
  SearchItem,
} from "@/types/items";

const PINNED_ITEMS_LIMIT = 10;
// The command palette searches in the browser, so it loads at most this many items
export const SEARCH_ITEMS_LIMIT = 500;

// Newest edit first; id breaks ties so seeded rows with equal timestamps keep a stable order
const NEWEST_EDIT_FIRST = [{ updatedAt: "desc" }, { id: "asc" }] satisfies Prisma.ItemOrderByWithRelationInput[];
// Item listings: pinned items on top, each group newest edit first. Part of the query, so
// pagination keeps the order across pages.
const PINNED_FIRST = [{ isPinned: "desc" }, ...NEWEST_EDIT_FIRST] satisfies Prisma.ItemOrderByWithRelationInput[];

const itemSummarySelect = {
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

const itemDetailSelect = {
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

export async function getPinnedItems(userId: string): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, isPinned: true },
    orderBy: NEWEST_EDIT_FIRST,
    take: PINNED_ITEMS_LIMIT,
    select: itemSummarySelect,
  });

  return items.map(toItemSummary);
}

// The favorites page's items, newest edit first. There is no favoritedAt column, so updatedAt
// stands in for when the item was favorited.
export async function getFavoriteItems(userId: string): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, isFavorite: true },
    orderBy: NEWEST_EDIT_FIRST,
    take: FAVORITES_LIMIT,
    select: itemSummarySelect,
  });

  return items.map(toItemSummary);
}

// "Recently used" only counts items that were opened or copied (lastUsedAt set).
export async function getRecentItems(
  userId: string,
  limit = DASHBOARD_RECENT_ITEMS_LIMIT,
): Promise<ItemSummary[]> {
  const items = await prisma.item.findMany({
    where: { userId, lastUsedAt: { not: null } },
    orderBy: [{ lastUsedAt: "desc" }, { id: "asc" }],
    take: limit,
    select: itemSummarySelect,
  });

  return items.map(toItemSummary);
}

// One page of the user's items of one system type, pinned first, then newest edit, with the total.
// Each card can copy its item, so the text to copy comes with the list.
export async function getItemsByType(
  userId: string,
  type: SystemTypeSlug,
  page = 1,
): Promise<Page<ItemCardSummary>> {
  const where = { userId, itemType: { name: type, isSystem: true } } satisfies Prisma.ItemWhereInput;

  return paginate(page, ITEMS_PER_PAGE, () => prisma.item.count({ where }), async (skip, take) => {
    const items = await prisma.item.findMany({
      where,
      orderBy: PINNED_FIRST,
      skip,
      take,
      select: { ...itemSummarySelect, content: true, url: true },
    });

    return items.map(({ content, url, ...item }) => ({
      ...toItemSummary(item),
      copyText: itemCopyText({ content, url }),
    }));
  });
}

// One page of the user's file items for the file list: each summary plus the stored file's name
// and size, pinned first
export async function getFileItems(userId: string, page = 1): Promise<Page<FileItemSummary>> {
  const where = { userId, itemType: { name: "file", isSystem: true } } satisfies Prisma.ItemWhereInput;

  return paginate(page, ITEMS_PER_PAGE, () => prisma.item.count({ where }), async (skip, take) => {
    const items = await prisma.item.findMany({
      where,
      orderBy: PINNED_FIRST,
      skip,
      take,
      select: { ...itemSummarySelect, fileName: true, fileSize: true, createdAt: true },
    });

    return items.map(({ fileName, fileSize, createdAt, ...item }) => ({
      ...toItemSummary(item),
      fileName,
      fileSize,
      createdAt,
    }));
  });
}

// One page of the user's items in one collection, every type, pinned first, then newest edit,
// with the total.
// Empty for a collection that isn't the user's, since the items are filtered by userId too.
export async function getCollectionItems(
  userId: string,
  collectionId: string,
  page = 1,
): Promise<Page<CollectionItem>> {
  const where = { userId, collections: { some: { collectionId } } } satisfies Prisma.ItemWhereInput;

  return paginate(page, ITEMS_PER_PAGE, () => prisma.item.count({ where }), async (skip, take) => {
    const items = await prisma.item.findMany({
      where,
      orderBy: PINNED_FIRST,
      skip,
      take,
      select: { ...itemSummarySelect, content: true, url: true, fileName: true, fileSize: true, createdAt: true },
    });

    return items.map(({ content, url, fileName, fileSize, createdAt, ...item }) => ({
      ...toItemSummary(item),
      copyText: itemCopyText({ content, url }),
      fileName,
      fileSize,
      createdAt,
    }));
  });
}

// The command palette's items: the user's newest edits first, each with a one-line preview.
// The full content is read to build the preview but never leaves the server.
export async function getSearchItems(userId: string): Promise<SearchItem[]> {
  const items = await prisma.item.findMany({
    where: { userId },
    orderBy: NEWEST_EDIT_FIRST,
    take: SEARCH_ITEMS_LIMIT,
    select: { ...itemSummarySelect, content: true, url: true, fileName: true },
  });

  return items.map(({ content, url, fileName, ...item }) => ({
    ...toItemSummary(item),
    preview: itemSearchPreview({ content, url, fileName }),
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

// The fields an item's type uses, for a create or an update. Fields the type doesn't use (a
// link's content) are left out, so they are never written.
function typeFieldData(fields: ItemEditFields, input: UpdateItemInput, file: ItemFile | undefined) {
  return {
    title: input.title,
    description: input.description,
    ...(fields.content && { content: input.content }),
    ...(fields.language && { language: input.language }),
    ...(fields.url && { url: input.url }),
    ...(fields.file && fileData(file)),
  };
}

// Connects each tag name to the item, creating the user's tag when it doesn't exist yet
function tagConnectOrCreate(userId: string, names: string[]) {
  return names.map((name) => ({
    where: { userId_name: { userId, name } },
    create: { name, userId },
  }));
}

// Saves an edit to one of the user's items and returns it as the drawer shows it; null when it
// doesn't exist or isn't theirs. Fields the item's type doesn't use (a link's content) are left
// alone; `file`, an already verified upload, replaces a file or image item's file. Tags are
// replaced: all are disconnected, then each name is connected or created for this user. Tags no
// item uses any more are kept. When `collectionIds` is given, the item's collections become that
// set: links to others are removed and new ones added, while kept links keep their addedAt. An id
// that isn't one of the user's collections throws CollectionNotFoundError and nothing is saved.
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
  const collectionIds = input.collectionIds;

  // Interactive, so the disconnect finishes before the connects start
  const item = await prisma.$transaction(async (tx) => {
    if (collectionIds) await assertOwnCollections(tx, userId, collectionIds);
    await tx.item.update({
      where,
      data: {
        ...typeFieldData(fields, input, file),
        tags: { set: [] },
        ...(collectionIds && { collections: { deleteMany: { collectionId: { notIn: collectionIds } } } }),
      },
      select: { id: true },
    });
    return tx.item.update({
      where,
      data: {
        tags: { connectOrCreate: tagConnectOrCreate(userId, input.tags) },
        ...(collectionIds && collectionIds.length > 0 && {
          collections: { createMany: { data: collectionLinks(collectionIds), skipDuplicates: true } },
        }),
      },
      select: itemDetailSelect,
    });
  });

  return toItemDetail(item);
}

// Creates an item of a system type for the user and returns it as the drawer shows it. The type
// is looked up by name, never taken as an id from the client. Fields the type doesn't use (a
// link's content) are not written; `file`, an already verified upload, is stored for file and
// image items. Each tag name is connected or created for this user, and the item is linked to
// each of `collectionIds`. An id that isn't one of the user's collections throws
// CollectionNotFoundError and nothing is created.
export async function createItem(userId: string, input: CreateItemInput, file?: ItemFile): Promise<ItemDetail> {
  const itemType = await prisma.itemType.findFirst({
    where: { name: input.type, isSystem: true, userId: null },
    select: { id: true },
  });
  if (!itemType) throw new Error(`System item type "${input.type}" is missing; run the seed`);

  const fields = itemEditFields(input.type);
  const collectionIds = input.collectionIds ?? [];

  // Serializable, so two parallel creates can't both pass the plan's item count
  const item = await prisma.$transaction(async (tx) => {
    await assertCanCreateItem(tx, userId, input.type);
    await assertOwnCollections(tx, userId, collectionIds);
    return tx.item.create({
      data: {
        userId,
        itemTypeId: itemType.id,
        ...typeFieldData(fields, input, file),
        tags: { connectOrCreate: tagConnectOrCreate(userId, input.tags) },
        ...(collectionIds.length > 0 && { collections: { create: collectionLinks(collectionIds) } }),
      },
      select: itemDetailSelect,
    });
  }, { isolationLevel: "Serializable" });

  return toItemDetail(item);
}

// The join rows that link an item to each collection; addedAt defaults to now
function collectionLinks(collectionIds: string[]) {
  return collectionIds.map((collectionId) => ({ collectionId }));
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

// Stars or unstars one of the user's items; false when it doesn't exist or isn't theirs
export async function setItemFavorite(userId: string, id: string, isFavorite: boolean): Promise<boolean> {
  return setItemFlag(userId, id, { isFavorite });
}

// Pins or unpins one of the user's items; false when it doesn't exist or isn't theirs
export async function setItemPinned(userId: string, id: string, isPinned: boolean): Promise<boolean> {
  return setItemFlag(userId, id, { isPinned });
}

// Starring and pinning aren't edits, so updatedAt keeps the last edit time and newest-edit lists
// don't reorder. The write matches that time too; if an edit landed in between, the plain write
// still saves the flag and keeps the edit's newer time.
async function setItemFlag(
  userId: string,
  id: string,
  flag: { isFavorite: boolean } | { isPinned: boolean },
): Promise<boolean> {
  const item = await prisma.item.findFirst({ where: { id, userId }, select: { updatedAt: true } });
  if (!item) return false;

  const { updatedAt } = item;
  const kept = await prisma.item.updateMany({ where: { id, userId, updatedAt }, data: { ...flag, updatedAt } });
  if (kept.count > 0) return true;

  const { count } = await prisma.item.updateMany({ where: { id, userId }, data: flag });
  return count > 0;
}

// Cached per request: the app shell (a Free user's plan usage) and the dashboard, profile and
// settings pages all ask for it.
export const getItemStats = cache(async function getItemStats(userId: string): Promise<ItemStats> {
  const [items, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { items, favoriteItems };
});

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
