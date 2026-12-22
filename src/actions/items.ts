"use server";

import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { CollectionNotFoundError } from "@/lib/db/collections";
import {
  createItem as addItem,
  deleteItem as removeItem,
  getItemFile,
  isFileKeyInUse,
  updateItem as saveItem,
} from "@/lib/db/items";
import { assertProAccess } from "@/lib/db/usage-limits";
import { isFileItemType, type FileItemType } from "@/lib/files";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { deleteFileQuietly } from "@/lib/r2";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { isUserFileKey, verifyUploadedFile } from "@/lib/uploads";
import { PlanLimitError } from "@/lib/usage-limits";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";
import { createItemSchema, fileKeySchema, itemIdSchema, updateItemSchema } from "@/lib/validations/items";
import type { ItemDetail, ItemFile } from "@/types/items";

export type UpdateItemState = ActionState<
  ItemDetail,
  {
    // One message per invalid field, for showing under each input
    fieldErrors: FieldErrors | null;
    // A Free plan limit refused the save: the form offers an upgrade
    upgradeRequired?: boolean;
  }
>;

const NOT_FOUND = "This item no longer exists.";

function failure(error: string, fieldErrors: FieldErrors | null = null): UpdateItemState {
  return actionFailure(error, { fieldErrors });
}

// An expected answer for a Free user, not a failure worth logging
function upgradeFailure(error: PlanLimitError): UpdateItemState {
  return actionFailure(error.message, { fieldErrors: null, upgradeRequired: true });
}

// A picked collection was deleted (or was never the user's) after the form loaded the list
const COLLECTION_GONE = "A collection you picked no longer exists. Pick again.";

function collectionFailure(): UpdateItemState {
  return failure(COLLECTION_GONE, { collectionIds: COLLECTION_GONE });
}

type UploadCheck = { file: ItemFile; failure: null } | { file: null; failure: UpdateItemState };

const UPLOAD_AGAIN = "Upload the file again.";

// A key another item already holds is refused: deleting either item would delete the other's file
function uploadAgainFailure(): UpdateItemState {
  return failure(UPLOAD_AGAIN, { file: UPLOAD_AGAIN });
}

// The answer for an error thrown while saving: the expected refusals keep their own message and
// field, anything else is logged under logLabel and answers the caller's generic message
function saveErrorState(error: unknown, logLabel: string, message: string): UpdateItemState {
  if (error instanceof CollectionNotFoundError) return collectionFailure();
  if (error instanceof PlanLimitError) return upgradeFailure(error);
  if (isUniqueViolation(error, "fileKey")) return uploadAgainFailure();
  console.error(logLabel, error);
  return failure(message);
}

// The verified upload, or a failure with the reason under the file field. isFileKeyInUse gives the
// early answer; the unique index on fileKey catches a parallel save that passed it too.
async function checkUpload(userId: string, type: FileItemType, key: string, name: string): Promise<UploadCheck> {
  if (await isFileKeyInUse(userId, key)) return { file: null, failure: uploadAgainFailure() };
  const verified = await verifyUploadedFile(userId, type, key, name);
  if (verified.ok) return { file: verified.file, failure: null };
  return { file: null, failure: failure(verified.error, { file: verified.error }) };
}

export async function updateItem(itemId: string, data: unknown): Promise<UpdateItemState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const id = itemIdSchema.safeParse(itemId);
  if (!id.success) return failure(NOT_FOUND);

  const parsed = updateItemSchema.safeParse(data);
  if (!parsed.success) {
    return failure(firstIssueMessage(parsed.error, "Check the highlighted fields"), firstFieldErrors(parsed.error));
  }

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  const { fileKey, fileName } = parsed.data;
  let file: ItemFile | undefined;
  let previousFileKey: string | null = null;

  try {
    // A replacement upload: checked against the item's own type, the old file deleted after saving
    if (fileKey && fileName) {
      // Uploading is Pro; editing a file item's text fields isn't
      await assertProAccess(userId);
      const existing = await getItemFile(userId, id.data);
      if (!existing) return failure(NOT_FOUND);
      if (!isFileItemType(existing.type)) return failure("This item can't hold a file.", { file: "This item can't hold a file." });

      const upload = await checkUpload(userId, existing.type, fileKey, fileName);
      if (upload.failure) return upload.failure;
      file = upload.file;
      previousFileKey = existing.fileKey;
    }

    // Scoped by userId: another user's item answers the same as a missing one. A failed save
    // keeps the new upload: the form still holds it for a retry, and discards it when it closes.
    const item = await saveItem(userId, id.data, parsed.data, file);
    if (!item) return failure(NOT_FOUND);
    if (file && previousFileKey) await deleteFileQuietly(previousFileKey);
    return { success: true, data: item, error: null, fieldErrors: null };
  } catch (error) {
    // The transaction rolled back, so neither the fields nor the links were saved.
    // A parallel save stored the same key first; the old file is kept
    return saveErrorState(error, "Updating the item failed", "Couldn't save the item. Try again.");
  }
}

// Same answer as an edit: the created item, or one message per invalid field
export type CreateItemState = UpdateItemState;

export async function createItem(data: unknown): Promise<CreateItemState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = createItemSchema.safeParse(data);
  if (!parsed.success) {
    return failure(firstIssueMessage(parsed.error, "Check the highlighted fields"), firstFieldErrors(parsed.error));
  }

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  const { type, fileKey, fileName } = parsed.data;
  let file: ItemFile | undefined;

  try {
    if (isFileItemType(type) && fileKey && fileName) {
      const upload = await checkUpload(userId, type, fileKey, fileName);
      if (upload.failure) return upload.failure;
      file = upload.file;
    }

    const item = await addItem(userId, parsed.data, file);
    return { success: true, data: item, error: null, fieldErrors: null };
  } catch (error) {
    // The upload is kept for a retry; the form discards it if it closes unsaved.
    // Over the item limit, or a file type on Free: the transaction created nothing
    return saveErrorState(error, "Creating the item failed", "Couldn't create the item. Try again.");
  }
}

export type DeleteItemState = ActionState<
  { id: string },
  {
    // The item is already gone (deleted elsewhere, or never the user's): the drawer treats it as deleted
    notFound: boolean;
  }
>;

function deleteFailure(error: string, notFound = false): DeleteItemState {
  return actionFailure(error, { notFound });
}

export async function deleteItem(itemId: string): Promise<DeleteItemState> {
  const userId = await getSignedInUserId();
  if (!userId) return deleteFailure(SIGNED_OUT_MESSAGE);

  const id = itemIdSchema.safeParse(itemId);
  if (!id.success) return deleteFailure(NOT_FOUND, true);

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return deleteFailure(rateLimitMessage(limit.reset));

  try {
    // Scoped by userId: another user's item answers the same as a missing one
    const deleted = await removeItem(userId, id.data);
    if (!deleted) return deleteFailure(NOT_FOUND, true);
    // After the row is gone: a failed R2 delete leaves an orphaned object, never a broken item
    if (deleted.fileKey) await deleteFileQuietly(deleted.fileKey);
    return { success: true, data: { id: id.data }, error: null, notFound: false };
  } catch (error) {
    console.error("Deleting the item failed", error);
    return deleteFailure("Couldn't delete the item. Try again.");
  }
}

// Deletes an upload the user abandoned (the form closed, the file was removed or replaced before
// saving). Best-effort and silent: only the user's own keys, and never one an item points at, so
// a call that races a save can't delete the saved file.
export async function discardUpload(fileKey: string): Promise<void> {
  const userId = await getSignedInUserId();
  if (!userId) return;

  const key = fileKeySchema.safeParse(fileKey);
  if (!key.success || !isUserFileKey(userId, key.data)) return;

  try {
    if (await isFileKeyInUse(userId, key.data)) return;
    await deleteFileQuietly(key.data);
  } catch (error) {
    console.error("Discarding the upload failed", error);
  }
}
