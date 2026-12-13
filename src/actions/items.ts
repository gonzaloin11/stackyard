"use server";

import { auth } from "@/auth";
import { updateItem as saveItem, type ItemDetail } from "@/lib/db/items";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";
import { itemIdSchema, updateItemSchema } from "@/lib/validations/items";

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
