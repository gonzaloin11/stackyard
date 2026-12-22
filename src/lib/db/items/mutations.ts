import { assertOwnCollections } from "@/lib/db/collections";
import { itemDetailSelect, systemType, toItemDetail } from "@/lib/db/items/select";
import { assertCanCreateItem } from "@/lib/db/usage-limits";
import { itemEditFields, type ItemEditFields } from "@/lib/item-fields";
import { prisma } from "@/lib/prisma";
import type { CreateItemInput, UpdateItemInput } from "@/lib/validations/items";
import type { ItemDetail, ItemFile } from "@/types/items";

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

// The answer to saving an AI-optimized prompt: the saved item, or why nothing was written
export type SavePromptResult = { status: "saved"; item: ItemDetail } | { status: "changed" } | { status: "missing" };

const PROMPT_TYPE = { name: "prompt", isSystem: true };

// Replaces only the content of one of the user's prompts, and only while its updatedAt still
// matches the version the AI rewrote, so a newer edit (another tab, the edit form) is never
// overwritten. "changed" when it was edited since; "missing" when it is gone, isn't the user's or
// isn't a prompt.
export async function savePromptContent(
  userId: string,
  id: string,
  content: string,
  expectedUpdatedAt: Date,
): Promise<SavePromptResult> {
  const where = { id, userId, itemType: PROMPT_TYPE };
  const { count } = await prisma.item.updateMany({ where: { ...where, updatedAt: expectedUpdatedAt }, data: { content } });

  if (count === 0) {
    const exists = await prisma.item.findFirst({ where, select: { id: true } });
    return exists ? { status: "changed" } : { status: "missing" };
  }

  const item = await prisma.item.findFirst({ where: { id, userId }, select: itemDetailSelect });
  return item ? { status: "saved", item: toItemDetail(item) } : { status: "missing" };
}
