"use server";

import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import {
  createCollection as addCollection,
  deleteCollection as removeCollection,
  updateCollection as editCollection,
  type CollectionLink,
} from "@/lib/db/collections";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { PlanLimitError } from "@/lib/usage-limits";
import { collectionIdSchema, createCollectionSchema, updateCollectionSchema } from "@/lib/validations/collections";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";

export type CreateCollectionState = ActionState<
  CollectionLink,
  {
    // One message per invalid field, for showing under each input
    fieldErrors: FieldErrors | null;
    // The Free plan's collection limit refused the create: the dialog offers an upgrade
    upgradeRequired?: boolean;
  }
>;

const DUPLICATE_NAME = "You already have a collection with this name.";
const NOT_FOUND = "This collection no longer exists.";

// The unique userId + name index is the collection's only one
function isDuplicateName(error: unknown): boolean {
  return isUniqueViolation(error);
}

function failure(error: string, fieldErrors: FieldErrors | null = null): CreateCollectionState {
  return actionFailure(error, { fieldErrors });
}

export async function createCollection(data: unknown): Promise<CreateCollectionState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = createCollectionSchema.safeParse(data);
  if (!parsed.success) {
    return failure(firstIssueMessage(parsed.error, "Check the highlighted fields"), firstFieldErrors(parsed.error));
  }

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  try {
    const collection = await addCollection(userId, parsed.data);
    return { success: true, data: collection, error: null, fieldErrors: null };
  } catch (error) {
    // The unique userId + name constraint: no check-then-insert, so two racing creates can't both pass
    if (isDuplicateName(error)) return failure(DUPLICATE_NAME, { name: DUPLICATE_NAME });
    // An expected answer for a Free user, not a failure worth logging
    if (error instanceof PlanLimitError) {
      return actionFailure(error.message, { fieldErrors: null, upgradeRequired: true });
    }
    console.error("Creating the collection failed", error);
    return failure("Couldn't create the collection. Try again.");
  }
}

export type UpdateCollectionState = CreateCollectionState & {
  // The collection is already gone (deleted elsewhere, or never the user's)
  notFound: boolean;
};

function updateFailure(
  error: string,
  fieldErrors: FieldErrors | null = null,
  notFound = false,
): UpdateCollectionState {
  return actionFailure(error, { fieldErrors, notFound });
}

export async function updateCollection(collectionId: unknown, data: unknown): Promise<UpdateCollectionState> {
  const userId = await getSignedInUserId();
  if (!userId) return updateFailure(SIGNED_OUT_MESSAGE);

  const id = collectionIdSchema.safeParse(collectionId);
  if (!id.success) return updateFailure(NOT_FOUND, null, true);

  const parsed = updateCollectionSchema.safeParse(data);
  if (!parsed.success) {
    return updateFailure(firstIssueMessage(parsed.error, "Check the highlighted fields"), firstFieldErrors(parsed.error));
  }

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return updateFailure(rateLimitMessage(limit.reset));

  try {
    // Scoped by userId: another user's collection answers the same as a missing one
    const collection = await editCollection(userId, id.data, parsed.data);
    if (!collection) return updateFailure(NOT_FOUND, null, true);
    return { success: true, data: collection, error: null, fieldErrors: null, notFound: false };
  } catch (error) {
    if (isDuplicateName(error)) return updateFailure(DUPLICATE_NAME, { name: DUPLICATE_NAME });
    console.error("Updating the collection failed", error);
    return updateFailure("Couldn't save the collection. Try again.");
  }
}

export type DeleteCollectionState = ActionState<
  { id: string },
  {
    // The collection is already gone: the page and cards treat it as deleted
    notFound: boolean;
  }
>;

function deleteFailure(error: string, notFound = false): DeleteCollectionState {
  return actionFailure(error, { notFound });
}

// Deletes the collection only: its items stay, minus their link to it
export async function deleteCollection(collectionId: unknown): Promise<DeleteCollectionState> {
  const userId = await getSignedInUserId();
  if (!userId) return deleteFailure(SIGNED_OUT_MESSAGE);

  const id = collectionIdSchema.safeParse(collectionId);
  if (!id.success) return deleteFailure(NOT_FOUND, true);

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return deleteFailure(rateLimitMessage(limit.reset));

  try {
    const deleted = await removeCollection(userId, id.data);
    if (!deleted) return deleteFailure(NOT_FOUND, true);
    return { success: true, data: { id: id.data }, error: null, notFound: false };
  } catch (error) {
    console.error("Deleting the collection failed", error);
    return deleteFailure("Couldn't delete the collection. Try again.");
  }
}
