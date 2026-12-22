import { z } from "zod";
import { SYSTEM_TYPE_SLUGS } from "@/lib/constants/item-types";
import { FILE_NAME_MAX_LENGTH } from "@/lib/files";
import { ITEM_LIMITS, itemIdSchema } from "@/lib/validations/items";

// What the item forms send to ask for tag suggestions: their current, possibly unsaved values,
// so it works in New item too. The tags are the ones already on the item, so they aren't repeated.
export const autoTagInputSchema = z
  .object({
    title: z.string().trim().max(ITEM_LIMITS.title, "Title is too long"),
    // Not trimmed, as in the item schemas; only cut before the call
    content: z.string().max(ITEM_LIMITS.content, "Content is too long").default(""),
    // Capped per tag too: every tag goes into the prompt, and input tokens are billed
    tags: z
      .array(z.string().trim().max(ITEM_LIMITS.tag, "Tag is too long"))
      .max(ITEM_LIMITS.tags, "Too many tags")
      .default([])
      .transform((tags) => tags.filter(Boolean)),
  })
  .refine((input) => input.title !== "" || input.content.trim() !== "", {
    error: "Add a title or content first.",
  });

export type AutoTagInput = z.infer<typeof autoTagInputSchema>;

// What the item forms send to ask for a description: their current, possibly unsaved values, only
// the fields the item's type shows. Links send a URL and files a file name (never the file itself),
// so every type has something to summarize. The language alone isn't enough.
export const descriptionInputSchema = z
  .object({
    // null for a custom type, which has no system slug
    type: z.enum(SYSTEM_TYPE_SLUGS, { error: "Unknown item type" }).nullable().default(null),
    title: z.string().trim().max(ITEM_LIMITS.title, "Title is too long").default(""),
    // Not trimmed, as in the item schemas; only cut before the call
    content: z.string().max(ITEM_LIMITS.content, "Content is too long").default(""),
    url: z.string().trim().max(ITEM_LIMITS.url, "URL is too long").default(""),
    fileName: z.string().trim().max(FILE_NAME_MAX_LENGTH, "File name is too long").default(""),
    language: z.string().trim().max(ITEM_LIMITS.language, "Language is too long").default(""),
  })
  .refine(
    (input) => input.title !== "" || input.content.trim() !== "" || input.url !== "" || input.fileName !== "",
    { error: "Add a title or content first." },
  );

export type DescriptionInput = z.infer<typeof descriptionInputSchema>;

// Shown for a malformed id and for an item that is gone or isn't the user's
export const SAVED_ITEM_GONE = "This item no longer exists.";

// What the item drawer sends for AI on a saved item: only its id. The server reads the item,
// scoped by the user, so the AI never works on text the item doesn't hold.
const savedItemInputSchema = z.object({
  itemId: z
    .string({ error: SAVED_ITEM_GONE })
    .refine((id) => itemIdSchema.safeParse(id).success, { error: SAVED_ITEM_GONE }),
});

export type SavedItemRequest = z.infer<typeof savedItemInputSchema>;

// Explain a saved snippet or command
export const explainCodeInputSchema = savedItemInputSchema;

// Optimize a saved prompt
export const optimizePromptInputSchema = savedItemInputSchema;

// The prompt was edited after the AI rewrote it, so the rewrite is of an older version
export const PROMPT_CHANGED = "This prompt changed since it was optimized. Optimize again.";

// What the item drawer sends to save an optimized prompt the user accepted: the rewrite, and the
// updatedAt of the version it was made from, so a newer edit is never overwritten
export const applyOptimizedPromptSchema = savedItemInputSchema.extend({
  // Not trimmed, as in the item schemas
  content: z
    .string()
    .max(ITEM_LIMITS.content, "The improved prompt is too long.")
    .refine((content) => content.trim() !== "", { error: "The improved prompt is empty." }),
  expectedUpdatedAt: z.coerce.date({ error: PROMPT_CHANGED }),
});
