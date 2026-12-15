import { describe, expect, it } from "vitest";
import { createItemSchema, ITEM_LIMITS, updateItemSchema, uploadRequestSchema } from "@/lib/validations/items";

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
    for (const type of ["file", "image"]) {
      expect(createItemSchema.parse({ ...VALID, type, fileKey: "k", fileName: "a.png" }).type).toBe(type);
    }
  });

  it("requires an upload for a file or image, under the file field", () => {
    for (const type of ["file", "image"]) {
      expect(issuesFor({ type, title: "Doc", tags: [] })).toEqual([{ path: ["file"], message: "Upload a file" }]);
    }
  });

  it("trims the file name and keeps the key", () => {
    const parsed = createItemSchema.parse({ type: "file", title: "Doc", tags: [], fileKey: "user_1/k.pdf", fileName: " a.pdf " });
    expect(parsed).toMatchObject({ fileKey: "user_1/k.pdf", fileName: "a.pdf" });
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

  it("rejects unknown and missing types", () => {
    for (const type of ["widget", undefined]) {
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

describe("updateItemSchema file fields", () => {
  it("accepts a replacement key and name together, or neither", () => {
    expect(updateItemSchema.parse({ ...VALID, fileKey: "k", fileName: "a.png" })).toMatchObject({ fileKey: "k", fileName: "a.png" });
    expect(updateItemSchema.parse(VALID)).not.toHaveProperty("fileKey");
  });

  it("rejects a key without its name, or a name without its key", () => {
    for (const extra of [{ fileKey: "k" }, { fileName: "a.png" }]) {
      const result = updateItemSchema.safeParse({ ...VALID, ...extra });
      expect(result.success ? [] : result.error.issues.map(({ path, message }) => ({ path, message }))).toEqual([
        { path: ["file"], message: "Upload the file again." },
      ]);
    }
  });
});

describe("uploadRequestSchema", () => {
  it("accepts a file or image with a trimmed name and a whole size", () => {
    expect(uploadRequestSchema.parse({ type: "image", fileName: " logo.png ", fileSize: 10 })).toEqual({
      type: "image",
      fileName: "logo.png",
      fileSize: 10,
    });
  });

  it("rejects other types, a blank name and a bad size", () => {
    expect(uploadRequestSchema.safeParse({ type: "snippet", fileName: "a.txt", fileSize: 1 }).success).toBe(false);
    expect(uploadRequestSchema.safeParse({ type: "file", fileName: " ", fileSize: 1 }).success).toBe(false);
    expect(uploadRequestSchema.safeParse({ type: "file", fileName: "a.txt", fileSize: -1 }).success).toBe(false);
    expect(uploadRequestSchema.safeParse({ type: "file", fileName: "a.txt", fileSize: "1" }).success).toBe(false);
  });
});

describe("collectionIds", () => {
  it("is optional on an edit, so a payload without it leaves the collections alone", () => {
    expect(updateItemSchema.parse(VALID)).not.toHaveProperty("collectionIds");
  });

  it("keeps an empty list, which clears the collections", () => {
    expect(updateItemSchema.parse({ ...VALID, collectionIds: [] }).collectionIds).toEqual([]);
  });

  it("removes duplicate ids", () => {
    expect(createItemSchema.parse({ ...VALID, type: "snippet", collectionIds: ["col_1", "col_2", "col_1"] }).collectionIds).toEqual([
      "col_1",
      "col_2",
    ]);
  });

  it("rejects ids that can't be collection ids", () => {
    for (const id of ["", "has space", "a".repeat(65), "col_1;drop"]) {
      expect(messageFor({ ...VALID, collectionIds: [id] })).toBe("Pick collections from the list");
    }
  });

  it("rejects more ids than the cap", () => {
    const ids = Array.from({ length: ITEM_LIMITS.collections + 1 }, (_, index) => `col_${index}`);
    expect(messageFor({ ...VALID, collectionIds: ids })).toBe(`Pick ${ITEM_LIMITS.collections} collections or fewer`);
  });

  it("rejects a value that isn't a list", () => {
    expect(updateItemSchema.safeParse({ ...VALID, collectionIds: "col_1" }).success).toBe(false);
  });
});
