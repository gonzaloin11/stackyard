"use server";

import { z } from "zod";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { setCollectionFavorite } from "@/lib/db/collections";
import { setItemFavorite } from "@/lib/db/items";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { collectionIdSchema } from "@/lib/validations/collections";
import { itemIdSchema } from "@/lib/validations/items";

export interface ToggleFavoriteState {
  success: boolean;
  data: { id: string; isFavorite: boolean } | null;
  error: string | null;
  // The row is already gone (deleted elsewhere, or never the user's)
  notFound: boolean;
}

const favoriteValueSchema = z.boolean();

function failure(error: string, notFound = false): ToggleFavoriteState {
  return { success: false, data: null, error, notFound };
}

interface FavoriteTarget {
  idSchema: z.ZodType<string>;
  save: (userId: string, id: string, isFavorite: boolean) => Promise<boolean>;
  notFound: string;
  saveError: string;
  logMessage: string;
}

// The client sends the value it wants, not "flip": a double click or a second tab can't invert it
async function setFavorite(target: FavoriteTarget, rawId: unknown, rawValue: unknown): Promise<ToggleFavoriteState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const id = target.idSchema.safeParse(rawId);
  if (!id.success) return failure(target.notFound, true);

  const value = favoriteValueSchema.safeParse(rawValue);
  if (!value.success) return failure("Invalid favorite value.");

  const limit = await checkRateLimit("toggles", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  try {
    // Scoped by userId: another user's row answers the same as a missing one
    const saved = await target.save(userId, id.data, value.data);
    if (!saved) return failure(target.notFound, true);
    return { success: true, data: { id: id.data, isFavorite: value.data }, error: null, notFound: false };
  } catch (error) {
    console.error(target.logMessage, error);
    return failure(target.saveError);
  }
}

const ITEM_TARGET: FavoriteTarget = {
  idSchema: itemIdSchema,
  save: setItemFavorite,
  notFound: "This item no longer exists.",
  saveError: "Couldn't update the item's favorite. Try again.",
  logMessage: "Updating the item's favorite failed",
};

const COLLECTION_TARGET: FavoriteTarget = {
  idSchema: collectionIdSchema,
  save: setCollectionFavorite,
  notFound: "This collection no longer exists.",
  saveError: "Couldn't update the collection's favorite. Try again.",
  logMessage: "Updating the collection's favorite failed",
};

export async function toggleItemFavorite(itemId: unknown, isFavorite: unknown): Promise<ToggleFavoriteState> {
  return setFavorite(ITEM_TARGET, itemId, isFavorite);
}

export async function toggleCollectionFavorite(
  collectionId: unknown,
  isFavorite: unknown,
): Promise<ToggleFavoriteState> {
  return setFavorite(COLLECTION_TARGET, collectionId, isFavorite);
}
