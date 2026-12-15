import { z } from "zod";
import { CREATABLE_TYPE_SLUGS } from "@/lib/constants/item-types";
import { FILE_ITEM_TYPES, FILE_NAME_MAX_LENGTH, isFileItemType } from "@/lib/files";

// Item ids are cuids. The cap and charset turn junk ids away before they reach the database.
export const itemIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

export const ITEM_LIMITS = {
  title: 200,
  description: 2000,
  content: 100_000,
  language: 50,
  url: 2048,
  tag: 50,
  tags: 20,
  collections: 100,
} as const;

const PICK_FROM_LIST = "Pick collections from the list";

// Trimmed; blank becomes null so an emptied field clears the column
function optionalText(max: number, message: string) {
  return z
    .string()
    .trim()
    .max(max, message)
    .nullish()
    .transform((value) => value || null);
}

const itemFieldsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(ITEM_LIMITS.title, `Title must be ${ITEM_LIMITS.title} characters or fewer`),
  description: optionalText(ITEM_LIMITS.description, `Description must be ${ITEM_LIMITS.description} characters or fewer`),
  // Not trimmed: leading indentation matters in code. Whitespace-only content becomes null.
  content: z
    .string()
    .max(ITEM_LIMITS.content, "Content is too long")
    .nullish()
    .transform((value) => (value?.trim() ? value : null)),
  language: optionalText(ITEM_LIMITS.language, `Language must be ${ITEM_LIMITS.language} characters or fewer`),
  // http(s) only: the drawer links to it. Trimmed first, so pasted spaces are never stored.
  url: z
    .string()
    .trim()
    .pipe(
      z.union([
        z.literal(""),
        z.url({ protocol: /^https?$/, error: "Enter a valid http or https URL" }).max(ITEM_LIMITS.url, "URL is too long"),
      ]),
    )
    .nullish()
    .transform((value) => value || null),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tags can't be empty")
        .max(ITEM_LIMITS.tag, `Each tag must be ${ITEM_LIMITS.tag} characters or fewer`),
    )
    .max(ITEM_LIMITS.tags, `Use ${ITEM_LIMITS.tags} tags or fewer`)
    .transform((tags) => [...new Set(tags)]),
  // The collections the item belongs to, as a whole set. Absent on an edit means "leave them as
  // they are"; the server checks every id is one of the user's collections before linking.
  collectionIds: z
    .array(z.string().min(1, PICK_FROM_LIST).max(64, PICK_FROM_LIST).regex(/^[A-Za-z0-9_-]+$/, PICK_FROM_LIST))
    .max(ITEM_LIMITS.collections, `Pick ${ITEM_LIMITS.collections} collections or fewer`)
    .transform((ids) => [...new Set(ids)])
    .optional(),
  // A file or image upload: the key the upload route returned and the file's original name.
  // Only file and image items use them; the server checks the stored object before saving.
  fileKey: z.string().min(1).max(300).optional(),
  fileName: z.string().trim().min(1).max(FILE_NAME_MAX_LENGTH).optional(),
});

const UPLOAD_AGAIN = "Upload the file again.";

// The key and the name travel together
function requireFilePair(input: { fileKey?: string; fileName?: string }, context: z.RefinementCtx) {
  if (Boolean(input.fileKey) !== Boolean(input.fileName)) {
    context.addIssue({ code: "custom", path: ["file"], message: UPLOAD_AGAIN });
  }
}

// An edit. A file or image item may also carry a replacement upload.
export const updateItemSchema = itemFieldsSchema.superRefine(requireFilePair);

export type UpdateItemInput = z.infer<typeof updateItemSchema>;

// The edit fields plus the type, which only the creatable system types may be. A link needs
// its URL and a file or image its upload; the other types ignore them.
export const createItemSchema = itemFieldsSchema
  .extend({
    type: z.enum(CREATABLE_TYPE_SLUGS, { error: "Choose a type" }),
  })
  .superRefine((input, context) => {
    requireFilePair(input, context);
    if (input.type === "link" && !input.url) {
      context.addIssue({ code: "custom", path: ["url"], message: "URL is required" });
    }
    if (isFileItemType(input.type) && !input.fileKey) {
      context.addIssue({ code: "custom", path: ["file"], message: "Upload a file" });
    }
  });

export type CreateItemInput = z.infer<typeof createItemSchema>;

// What the upload route needs to sign an upload URL. Size and name rules are checked by checkFile.
export const uploadRequestSchema = z.object({
  type: z.enum(FILE_ITEM_TYPES, { error: "Choose a file or image" }),
  fileName: z.string().trim().min(1, "Choose a file").max(FILE_NAME_MAX_LENGTH),
  fileSize: z.number().int().nonnegative(),
});

export const fileKeySchema = z.string().min(1).max(300);
