"use server";

import { z } from "zod";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { setItemPinned } from "@/lib/db/items";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { itemIdSchema } from "@/lib/validations/items";

export interface ToggleItemPinState {
  success: boolean;
  data: { id: string; isPinned: boolean } | null;
  error: string | null;
  // The item is already gone (deleted elsewhere, or never the user's)
  notFound: boolean;
}

const NOT_FOUND = "This item no longer exists.";

const pinValueSchema = z.boolean();

function failure(error: string, notFound = false): ToggleItemPinState {
  return { success: false, data: null, error, notFound };
}

// The client sends the value it wants, not "flip": a double click or a second tab can't invert it
export async function toggleItemPin(itemId: unknown, isPinned: unknown): Promise<ToggleItemPinState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const id = itemIdSchema.safeParse(itemId);
  if (!id.success) return failure(NOT_FOUND, true);

  const value = pinValueSchema.safeParse(isPinned);
  if (!value.success) return failure("Invalid pin value.");

  const limit = await checkRateLimit("toggles", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  try {
    // Scoped by userId: another user's item answers the same as a missing one
    const saved = await setItemPinned(userId, id.data, value.data);
    if (!saved) return failure(NOT_FOUND, true);
    return { success: true, data: { id: id.data, isPinned: value.data }, error: null, notFound: false };
  } catch (error) {
    console.error("Updating the item's pin failed", error);
    return failure("Couldn't update the item's pin. Try again.");
  }
}
