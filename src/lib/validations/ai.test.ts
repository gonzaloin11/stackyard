import { describe, expect, it } from "vitest";
import { autoTagInputSchema } from "@/lib/validations/ai";
import { ITEM_LIMITS } from "@/lib/validations/items";

describe("autoTagInputSchema", () => {
  it("accepts a title, content and the item's tags", () => {
    const result = autoTagInputSchema.parse({ title: " useDebounce ", content: "  code", tags: [" react ", "hooks"] });

    expect(result).toEqual({ title: "useDebounce", content: "  code", tags: ["react", "hooks"] });
  });

  it("defaults missing content and tags to empty", () => {
    expect(autoTagInputSchema.parse({ title: "Hook" })).toEqual({ title: "Hook", content: "", tags: [] });
  });

  it("drops empty tags", () => {
    expect(autoTagInputSchema.parse({ title: "Hook", tags: ["react", " ", ""] }).tags).toEqual(["react"]);
  });

  it("accepts content without a title", () => {
    expect(autoTagInputSchema.safeParse({ title: "", content: "SELECT 1" }).success).toBe(true);
  });

  it.each([
    ["no title and no content", { title: "  ", content: " \n " }, "Add a title or content first."],
    ["a title over the limit", { title: "a".repeat(ITEM_LIMITS.title + 1) }, "Title is too long"],
    ["content over the limit", { title: "x", content: "a".repeat(ITEM_LIMITS.content + 1) }, "Content is too long"],
    [
      "too many tags",
      { title: "x", tags: Array.from({ length: ITEM_LIMITS.tags + 1 }, (_, i) => `t${i}`) },
      "Too many tags",
    ],
    // Each tag goes into the prompt: an uncapped one would be billed as input tokens
    ["a tag over the tag limit", { title: "x", tags: ["a".repeat(ITEM_LIMITS.tag + 1)] }, "Tag is too long"],
  ])("rejects %s", (_case, data, message) => {
    const result = autoTagInputSchema.safeParse(data);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });
});
