import { z } from "zod";
import { SYSTEM_TYPE_SLUGS } from "@/lib/constants/item-types";
import { FILE_NAME_MAX_LENGTH } from "@/lib/files";
import { ITEM_LIMITS } from "@/lib/validations/items";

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
