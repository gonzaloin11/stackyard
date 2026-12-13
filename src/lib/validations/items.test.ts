import { describe, expect, it } from "vitest";
import { createItemSchema, ITEM_LIMITS, updateItemSchema } from "@/lib/validations/items";

const VALID = {
  title: "useDebounce hook",
  description: "Delay a value",
  content: "export function useDebounce() {}",
  language: "typescript",
  url: "https://react.dev",
  tags: ["react", "hooks"],
};

function messageFor(input: Record<string, unknown>): string | undefined {
  const result = updateItemSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("updateItemSchema", () => {
  it("accepts a full payload", () => {
    expect(updateItemSchema.parse(VALID)).toEqual(VALID);
  });

  it("trims the title, description, language and tags", () => {
    const parsed = updateItemSchema.parse({
      ...VALID,
      title: "  Title  ",
      description: " Text ",
      language: " bash ",
      tags: [" git ", "cli"],
    });

    expect(parsed).toMatchObject({ title: "Title", description: "Text", language: "bash", tags: ["git", "cli"] });
  });

  it("keeps the content's leading indentation", () => {
    const content = "  indented();\n";

    expect(updateItemSchema.parse({ ...VALID, content }).content).toBe(content);
  });

  it("turns blank or missing optional fields into null", () => {
    const parsed = updateItemSchema.parse({ title: "Title", description: "  ", content: "\n ", url: "", tags: [] });

    expect(parsed).toEqual({ title: "Title", description: null, content: null, language: null, url: null, tags: [] });
  });

  it("removes duplicate tags", () => {
    expect(updateItemSchema.parse({ ...VALID, tags: ["git", " git", "cli"] }).tags).toEqual(["git", "cli"]);
  });

  it("requires a title", () => {
    expect(messageFor({ ...VALID, title: "   " })).toBe("Title is required");
    expect(messageFor({ ...VALID, title: undefined })).toBeDefined();
  });

  it("rejects a title over the limit", () => {
    expect(messageFor({ ...VALID, title: "a".repeat(ITEM_LIMITS.title + 1) })).toBe(
      `Title must be ${ITEM_LIMITS.title} characters or fewer`,
    );
  });

  it("trims the URL before validating it", () => {
    expect(updateItemSchema.parse({ ...VALID, url: "  https://react.dev  " }).url).toBe("https://react.dev");
    expect(updateItemSchema.parse({ ...VALID, url: "   " }).url).toBeNull();
  });

  it("rejects URLs that aren't http or https", () => {
    expect(messageFor({ ...VALID, url: "not a url" })).toBe("Enter a valid http or https URL");
    expect(messageFor({ ...VALID, url: "javascript:alert(1)" })).toBe("Enter a valid http or https URL");
    expect(messageFor({ ...VALID, url: "ftp://example.com/file" })).toBe("Enter a valid http or https URL");
  });

  it("rejects empty tags and too many tags", () => {
    expect(messageFor({ ...VALID, tags: ["git", " "] })).toBe("Tags can't be empty");
    expect(messageFor({ ...VALID, tags: Array.from({ length: ITEM_LIMITS.tags + 1 }, (_, i) => `t${i}`) })).toBe(
      `Use ${ITEM_LIMITS.tags} tags or fewer`,
    );
  });

  it("requires tags to be an array of strings", () => {
    expect(messageFor({ ...VALID, tags: "git, cli" })).toBeDefined();
    expect(messageFor({ ...VALID, tags: [1] })).toBeDefined();
  });

  it("rejects content over the limit", () => {
    expect(messageFor({ ...VALID, content: "a".repeat(ITEM_LIMITS.content + 1) })).toBe("Content is too long");
  });
});

describe("createItemSchema", () => {
  function issuesFor(input: Record<string, unknown>) {
    const result = createItemSchema.safeParse(input);
    return result.success ? [] : result.error.issues.map(({ path, message }) => ({ path, message }));
  }

  it("accepts each creatable type and keeps it", () => {
    for (const type of ["snippet", "prompt", "command", "note", "link"]) {
      expect(createItemSchema.parse({ ...VALID, type }).type).toBe(type);
    }
  });

  it("applies the edit rules to the other fields", () => {
    expect(createItemSchema.parse({ type: "note", title: "  Standup  ", description: " ", tags: ["a", "a"] })).toEqual({
      type: "note",
      title: "Standup",
      description: null,
      content: null,
      language: null,
      url: null,
      tags: ["a"],
    });
  });

  it("rejects file, image, unknown and missing types", () => {
    for (const type of ["file", "image", "widget", undefined]) {
      expect(issuesFor({ ...VALID, type })).toEqual([{ path: ["type"], message: "Choose a type" }]);
    }
  });

  it("requires a URL for a link, under the url field", () => {
    expect(issuesFor({ type: "link", title: "Docs", url: "  ", tags: [] })).toEqual([
      { path: ["url"], message: "URL is required" },
    ]);
    expect(issuesFor({ type: "link", title: "Docs", tags: [] })).toEqual([{ path: ["url"], message: "URL is required" }]);
  });

  it("doesn't require a URL for other types", () => {
    expect(issuesFor({ type: "snippet", title: "Hook", tags: [] })).toEqual([]);
  });

  it("still rejects a non-http URL on a link", () => {
    expect(issuesFor({ type: "link", title: "Bad", url: "javascript:alert(1)", tags: [] })).toEqual([
      { path: ["url"], message: "Enter a valid http or https URL" },
    ]);
  });

  it("requires a title", () => {
    expect(issuesFor({ type: "note", title: " ", tags: [] })).toEqual([{ path: ["title"], message: "Title is required" }]);
  });
});
