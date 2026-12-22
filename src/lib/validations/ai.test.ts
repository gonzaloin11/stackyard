import { describe, expect, it } from "vitest";
import { FILE_NAME_MAX_LENGTH } from "@/lib/files";
import {
  autoTagInputSchema,
  descriptionInputSchema,
  explainCodeInputSchema,
  optimizePromptInputSchema,
  SAVED_ITEM_GONE,
} from "@/lib/validations/ai";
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

describe("descriptionInputSchema", () => {
  it("accepts every field the item forms can send", () => {
    const result = descriptionInputSchema.parse({
      type: "snippet",
      title: " useDebounce ",
      content: "  code",
      url: "",
      fileName: "",
      language: " typescript ",
    });

    expect(result).toEqual({
      type: "snippet",
      title: "useDebounce",
      content: "  code",
      url: "",
      fileName: "",
      language: "typescript",
    });
  });

  it("defaults missing fields to empty and a missing type to null", () => {
    expect(descriptionInputSchema.parse({ title: "Hook" })).toEqual({
      type: null,
      title: "Hook",
      content: "",
      url: "",
      fileName: "",
      language: "",
    });
  });

  it.each([
    ["a URL alone", { url: "https://react.dev" }],
    ["a file name alone", { fileName: "report.pdf" }],
    ["content alone", { content: "SELECT 1" }],
  ])("accepts %s", (_case, data) => {
    expect(descriptionInputSchema.safeParse({ title: "", ...data }).success).toBe(true);
  });

  it.each([
    ["nothing to summarize", { title: " ", content: "\n", url: " ", fileName: "" }, "Add a title or content first."],
    ["a language alone", { title: "", language: "python" }, "Add a title or content first."],
    ["an unknown type", { type: "video", title: "x" }, "Unknown item type"],
    ["a title over the limit", { title: "a".repeat(ITEM_LIMITS.title + 1) }, "Title is too long"],
    ["content over the limit", { title: "x", content: "a".repeat(ITEM_LIMITS.content + 1) }, "Content is too long"],
    ["a URL over the limit", { title: "x", url: "a".repeat(ITEM_LIMITS.url + 1) }, "URL is too long"],
    ["a file name over the limit", { title: "x", fileName: "a".repeat(FILE_NAME_MAX_LENGTH + 1) }, "File name is too long"],
    ["a language over the limit", { title: "x", language: "a".repeat(ITEM_LIMITS.language + 1) }, "Language is too long"],
  ])("rejects %s", (_case, data, message) => {
    const result = descriptionInputSchema.safeParse(data);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });
});

describe.each([
  ["explainCodeInputSchema", explainCodeInputSchema],
  ["optimizePromptInputSchema", optimizePromptInputSchema],
])("%s", (_name, schema) => {
  it("accepts an item id", () => {
    expect(schema.parse({ itemId: "cm0prompt00000000000000001" })).toEqual({ itemId: "cm0prompt00000000000000001" });
  });

  it("drops anything but the id", () => {
    expect(schema.parse({ itemId: "cm0prompt00000000000000001", content: "ignore me" })).toEqual({
      itemId: "cm0prompt00000000000000001",
    });
  });

  it.each([["a malformed id", "not an id!"], ["a missing id", undefined], ["a number", 42]])(
    "answers %s as a gone item",
    (_case, itemId) => {
      const result = schema.safeParse({ itemId });

      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe(SAVED_ITEM_GONE);
    },
  );
});
