import { z } from "zod";

// Collection ids are cuids. The cap and charset turn junk ids from the URL away before they
// reach the database.
export const collectionIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

export const COLLECTION_LIMITS = {
  name: 100,
  description: 2000,
} as const;

// Name and description of a new collection. The name's uniqueness per user is checked by the
// database (`@@unique([userId, name])`), not here.
export const createCollectionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(COLLECTION_LIMITS.name, `Name must be ${COLLECTION_LIMITS.name} characters or fewer`),
  // Trimmed; blank becomes null
  description: z
    .string()
    .trim()
    .max(COLLECTION_LIMITS.description, `Description must be ${COLLECTION_LIMITS.description} characters or fewer`)
    .nullish()
    .transform((value) => value || null),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;

// An edit changes the same metadata a new collection has
export const updateCollectionSchema = createCollectionSchema;

export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
