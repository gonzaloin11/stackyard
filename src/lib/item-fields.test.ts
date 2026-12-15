import { describe, expect, it } from "vitest";
import {
  hasFormChanges,
  itemCopyText,
  itemEditFields,
  itemFormValues,
  itemPayload,
  itemSearchPreview,
  parseTagInput,
  SEARCH_PREVIEW_LENGTH,
  sameIdSet,
  visibleFormValues,
} from "@/lib/item-fields";

describe("itemEditFields", () => {
  it("gives snippets and commands content and language", () => {
    expect(itemEditFields("snippet")).toEqual({ content: true, language: true, url: false, file: false });
    expect(itemEditFields("command")).toEqual({ content: true, language: true, url: false, file: false });
  });

  it("gives prompts and notes content only", () => {
    expect(itemEditFields("prompt")).toEqual({ content: true, language: false, url: false, file: false });
    expect(itemEditFields("note")).toEqual({ content: true, language: false, url: false, file: false });
  });

  it("gives links a URL only", () => {
    expect(itemEditFields("link")).toEqual({ content: false, language: false, url: true, file: false });
  });

  it("gives files and images an uploaded file only", () => {
    const fileOnly = { content: false, language: false, url: false, file: true };
    expect(itemEditFields("file")).toEqual(fileOnly);
    expect(itemEditFields("image")).toEqual(fileOnly);
  });

  it("gives custom types no type-specific field", () => {
    expect(itemEditFields(null)).toEqual({ content: false, language: false, url: false, file: false });
  });
});

describe("parseTagInput", () => {
  it("splits on commas and trims each tag", () => {
    expect(parseTagInput("react,  hooks ,state")).toEqual(["react", "hooks", "state"]);
  });

  it("drops empty entries and duplicates", () => {
    expect(parseTagInput(" react, , hooks,react,")).toEqual(["react", "hooks"]);
  });

  it("returns no tags for blank input", () => {
    expect(parseTagInput("")).toEqual([]);
    expect(parseTagInput(" , ")).toEqual([]);
  });
});

describe("itemFormValues", () => {
  it("turns null fields into empty strings and joins the tags", () => {
    const values = itemFormValues({
      title: "Lucide icons",
      description: null,
      content: null,
      language: null,
      url: "https://lucide.dev",
      tags: ["icons", "ui"],
    });

    expect(values).toEqual({
      title: "Lucide icons",
      description: "",
      content: "",
      language: "",
      url: "https://lucide.dev",
      tags: "icons, ui",
    });
  });
});

describe("hasFormChanges", () => {
  const INITIAL = { title: "T", description: "", content: "code", language: "ts", url: "", tags: "a, b" };

  it("is false for the untouched values", () => {
    expect(hasFormChanges({ ...INITIAL }, INITIAL)).toBe(false);
  });

  it("is true when a text field changes", () => {
    expect(hasFormChanges({ ...INITIAL, title: "T2" }, INITIAL)).toBe(true);
    expect(hasFormChanges({ ...INITIAL, content: "code " }, INITIAL)).toBe(true);
  });

  it("ignores tag spacing and empty entries", () => {
    expect(hasFormChanges({ ...INITIAL, tags: "a,b, " }, INITIAL)).toBe(false);
  });

  it("is true when tags are added, removed or reordered", () => {
    expect(hasFormChanges({ ...INITIAL, tags: "a, b, c" }, INITIAL)).toBe(true);
    expect(hasFormChanges({ ...INITIAL, tags: "a" }, INITIAL)).toBe(true);
    expect(hasFormChanges({ ...INITIAL, tags: "b, a" }, INITIAL)).toBe(true);
  });
});

describe("visibleFormValues", () => {
  const VALUES = { title: "T", description: "D", content: "C", language: "L", url: "https://u.dev", tags: "a" };

  it("blanks the URL for a snippet and keeps content and language", () => {
    expect(visibleFormValues(VALUES, itemEditFields("snippet"))).toEqual({ ...VALUES, url: "" });
  });

  it("blanks content and language for a link", () => {
    expect(visibleFormValues(VALUES, itemEditFields("link"))).toEqual({ ...VALUES, content: "", language: "" });
  });

  it("blanks language and URL for a note", () => {
    expect(visibleFormValues(VALUES, itemEditFields("note"))).toEqual({ ...VALUES, language: "", url: "" });
  });

  it("never touches title, description or tags", () => {
    const visible = visibleFormValues(VALUES, itemEditFields(null));
    expect([visible.title, visible.description, visible.tags]).toEqual(["T", "D", "a"]);
  });
});

describe("itemPayload", () => {
  const VALUES = { title: "T", description: "D", content: "C", language: "L", url: "https://u.dev", tags: "b, a, b" };

  it("sends content and language for a snippet, not the URL", () => {
    expect(itemPayload(VALUES, itemEditFields("snippet"))).toEqual({
      title: "T",
      description: "D",
      tags: ["b", "a"],
      content: "C",
      language: "L",
    });
  });

  it("sends only the URL for a link", () => {
    expect(itemPayload(VALUES, itemEditFields("link"))).toEqual({
      title: "T",
      description: "D",
      tags: ["b", "a"],
      url: "https://u.dev",
    });
  });

  it("sends content without language for a note", () => {
    const payload = itemPayload(VALUES, itemEditFields("note"));
    expect(payload.content).toBe("C");
    expect(payload).not.toHaveProperty("language");
    expect(payload).not.toHaveProperty("url");
  });

  it("sends only title, description and tags for a file or a custom type", () => {
    for (const type of ["file", null] as const) {
      expect(itemPayload(VALUES, itemEditFields(type))).toEqual({ title: "T", description: "D", tags: ["b", "a"] });
    }
  });
});

describe("itemCopyText", () => {
  it("copies the content when there is some", () => {
    expect(itemCopyText({ content: "npm outdated", url: null })).toBe("npm outdated");
  });

  it("copies the URL when the content is missing or empty", () => {
    expect(itemCopyText({ content: null, url: "https://lucide.dev" })).toBe("https://lucide.dev");
    expect(itemCopyText({ content: "", url: "https://lucide.dev" })).toBe("https://lucide.dev");
  });

  it("gives nothing to copy when the item has neither", () => {
    expect(itemCopyText({ content: "", url: null })).toBeNull();
    expect(itemCopyText({ content: null, url: null })).toBeNull();
  });
});

describe("itemSearchPreview", () => {
  it("collapses the content's whitespace into one line", () => {
    expect(itemSearchPreview({ content: "  git reset\n\n  --soft\tHEAD~1  ", url: null, fileName: null })).toBe(
      "git reset --soft HEAD~1"
    );
  });

  it("falls back to the URL, then the file name, when the content is empty", () => {
    expect(itemSearchPreview({ content: "   ", url: "https://lucide.dev", fileName: null })).toBe("https://lucide.dev");
    expect(itemSearchPreview({ content: null, url: null, fileName: "notes config.yaml" })).toBe("notes config.yaml");
  });

  it("gives no preview when the item has no content, URL or file name", () => {
    expect(itemSearchPreview({ content: "", url: null, fileName: null })).toBeNull();
  });

  it("keeps a preview of exactly the limit whole", () => {
    const content = "a".repeat(SEARCH_PREVIEW_LENGTH);

    expect(itemSearchPreview({ content, url: null, fileName: null })).toBe(content);
  });

  it("cuts longer content to the limit and adds an ellipsis", () => {
    const preview = itemSearchPreview({ content: "word ".repeat(30_000), url: null, fileName: null });

    expect(preview?.endsWith("…")).toBe(true);
    expect(Array.from(preview ?? "")).toHaveLength(SEARCH_PREVIEW_LENGTH);
  });

  it("never splits a character made of two code units at the cut", () => {
    const preview = itemSearchPreview({ content: "😀".repeat(SEARCH_PREVIEW_LENGTH + 5), url: null, fileName: null });

    expect(preview).toBe(`${"😀".repeat(SEARCH_PREVIEW_LENGTH)}…`);
  });
});

describe("sameIdSet", () => {
  it("is true for the same ids in another order", () => {
    expect(sameIdSet(["col_1", "col_2"], ["col_2", "col_1"])).toBe(true);
  });

  it("is true for two empty lists", () => {
    expect(sameIdSet([], [])).toBe(true);
  });

  it("is false when an id was added or removed", () => {
    expect(sameIdSet(["col_1"], ["col_1", "col_2"])).toBe(false);
    expect(sameIdSet(["col_1", "col_2"], ["col_1"])).toBe(false);
  });

  it("is false for the same size with a different id", () => {
    expect(sameIdSet(["col_1", "col_2"], ["col_1", "col_3"])).toBe(false);
  });
});
