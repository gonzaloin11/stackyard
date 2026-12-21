import { z } from "zod";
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
