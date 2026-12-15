import { z } from "zod";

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
