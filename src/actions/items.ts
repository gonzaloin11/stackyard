"use server";

import { auth } from "@/auth";
import {
  createItem as addItem,
  deleteItem as removeItem,
  updateItem as saveItem,
  type ItemDetail,
} from "@/lib/db/items";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";
import { createItemSchema, itemIdSchema, updateItemSchema } from "@/lib/validations/items";

export interface UpdateItemState {
  success: boolean;
  data: ItemDetail | null;
  error: string | null;
  // One message per invalid field, for showing under each input
  fieldErrors: FieldErrors | null;
}

const SIGNED_OUT = "Your session has ended. Sign in again.";
const NOT_FOUND = "This item no longer exists.";

function failure(error: string, fieldErrors: FieldErrors | null = null): UpdateItemState {
  return { success: false, data: null, error, fieldErrors };
}

export async function updateItem(itemId: string, data: unknown): Promise<UpdateItemState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return failure(SIGNED_OUT);

  const id = itemIdSchema.safeParse(itemId);
  if (!id.success) return failure(NOT_FOUND);

  const parsed = updateItemSchema.safeParse(data);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Check the highlighted fields", firstFieldErrors(parsed.error));
  }

  try {
    // Scoped by userId: another user's item answers the same as a missing one
    const item = await saveItem(userId, id.data, parsed.data);
    if (!item) return failure(NOT_FOUND);
    return { success: true, data: item, error: null, fieldErrors: null };
  } catch (error) {
    console.error("Updating the item failed", error);
    return failure("Couldn't save the item. Try again.");
  }
}

// Same answer as an edit: the created item, or one message per invalid field
export type CreateItemState = UpdateItemState;

export async function createItem(data: unknown): Promise<CreateItemState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return failure(SIGNED_OUT);

  const parsed = createItemSchema.safeParse(data);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Check the highlighted fields", firstFieldErrors(parsed.error));
  }

  try {
    const item = await addItem(userId, parsed.data);
    return { success: true, data: item, error: null, fieldErrors: null };
  } catch (error) {
    console.error("Creating the item failed", error);
    return failure("Couldn't create the item. Try again.");
  }
}

export interface DeleteItemState {
  success: boolean;
  data: { id: string } | null;
  error: string | null;
  // The item is already gone (deleted elsewhere, or never the user's): the drawer treats it as deleted
  notFound: boolean;
}

function deleteFailure(error: string, notFound = false): DeleteItemState {
  return { success: false, data: null, error, notFound };
}

export async function deleteItem(itemId: string): Promise<DeleteItemState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return deleteFailure(SIGNED_OUT);

  const id = itemIdSchema.safeParse(itemId);
  if (!id.success) return deleteFailure(NOT_FOUND, true);

  try {
    // Scoped by userId: another user's item answers the same as a missing one
    const deleted = await removeItem(userId, id.data);
    if (!deleted) return deleteFailure(NOT_FOUND, true);
    return { success: true, data: { id: id.data }, error: null, notFound: false };
  } catch (error) {
    console.error("Deleting the item failed", error);
    return deleteFailure("Couldn't delete the item. Try again.");
  }
}
