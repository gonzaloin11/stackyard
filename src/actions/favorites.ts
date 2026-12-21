"use server";

import { setCollectionFavorite } from "@/lib/db/collections";
import { setItemFavorite } from "@/lib/db/items";
import { setFlag, type FlagState, type FlagTarget } from "@/lib/flag-action";
import { collectionIdSchema } from "@/lib/validations/collections";
import { itemIdSchema } from "@/lib/validations/items";

export type ToggleFavoriteState = FlagState<"isFavorite">;

const ITEM_TARGET: FlagTarget<"isFavorite"> = {
  flag: "isFavorite",
  idSchema: itemIdSchema,
  save: setItemFavorite,
  notFound: "This item no longer exists.",
  invalidValue: "Invalid favorite value.",
  saveError: "Couldn't update the item's favorite. Try again.",
  logMessage: "Updating the item's favorite failed",
};

const COLLECTION_TARGET: FlagTarget<"isFavorite"> = {
  flag: "isFavorite",
  idSchema: collectionIdSchema,
  save: setCollectionFavorite,
  notFound: "This collection no longer exists.",
  invalidValue: "Invalid favorite value.",
  saveError: "Couldn't update the collection's favorite. Try again.",
  logMessage: "Updating the collection's favorite failed",
};

export async function toggleItemFavorite(itemId: unknown, isFavorite: unknown): Promise<ToggleFavoriteState> {
  return setFlag(ITEM_TARGET, itemId, isFavorite);
}

export async function toggleCollectionFavorite(
  collectionId: unknown,
  isFavorite: unknown,
): Promise<ToggleFavoriteState> {
  return setFlag(COLLECTION_TARGET, collectionId, isFavorite);
}
