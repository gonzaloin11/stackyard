"use server";

import { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { createCollection as addCollection, type CollectionLink } from "@/lib/db/collections";
import { getSignedInUserId } from "@/lib/session";
import { createCollectionSchema } from "@/lib/validations/collections";
import { firstFieldErrors, type FieldErrors } from "@/lib/validations/field-errors";

export interface CreateCollectionState {
  success: boolean;
  data: CollectionLink | null;
  error: string | null;
  // One message per invalid field, for showing under each input
  fieldErrors: FieldErrors | null;
}

const DUPLICATE_NAME = "You already have a collection with this name.";

function failure(error: string, fieldErrors: FieldErrors | null = null): CreateCollectionState {
  return { success: false, data: null, error, fieldErrors };
}

export async function createCollection(data: unknown): Promise<CreateCollectionState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = createCollectionSchema.safeParse(data);
  if (!parsed.success) {
    return failure(parsed.error.issues[0]?.message ?? "Check the highlighted fields", firstFieldErrors(parsed.error));
  }

  try {
    const collection = await addCollection(userId, parsed.data);
    return { success: true, data: collection, error: null, fieldErrors: null };
  } catch (error) {
    // The unique userId + name constraint: no check-then-insert, so two racing creates can't both pass
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return failure(DUPLICATE_NAME, { name: DUPLICATE_NAME });
    }
    console.error("Creating the collection failed", error);
    return failure("Couldn't create the collection. Try again.");
  }
}
