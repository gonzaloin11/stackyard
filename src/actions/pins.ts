"use server";

import { setItemPinned } from "@/lib/db/items";
import { setFlag, type FlagState, type FlagTarget } from "@/lib/flag-action";
import { itemIdSchema } from "@/lib/validations/items";

export type ToggleItemPinState = FlagState<"isPinned">;

const ITEM_PIN_TARGET: FlagTarget<"isPinned"> = {
  flag: "isPinned",
  idSchema: itemIdSchema,
  save: setItemPinned,
  notFound: "This item no longer exists.",
  invalidValue: "Invalid pin value.",
  saveError: "Couldn't update the item's pin. Try again.",
  logMessage: "Updating the item's pin failed",
};

export async function toggleItemPin(itemId: unknown, isPinned: unknown): Promise<ToggleItemPinState> {
  return setFlag(ITEM_PIN_TARGET, itemId, isPinned);
}
