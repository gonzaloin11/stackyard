import { describe, expect, it } from "vitest";
import { itemSearchFields, rankResults, searchScore } from "@/lib/search-rank";
import type { SearchItem } from "@/types/items";

function searchItem(overrides: Partial<SearchItem>): SearchItem {
  return {
    id: "item_1",
    title: "Untitled",
    description: null,
    type: "snippet",
    tags: [],
    isFavorite: false,
    isPinned: false,
    lastUsedAt: null,
    updatedAt: new Date("2026-12-10T10:00:00Z"),
    preview: null,
    ...overrides,
  };
}

const titled = (entry: { name: string }) => ({ title: entry.name });

describe("searchScore", () => {
  it("ranks a title start above a word start above a match inside a title word", () => {
    const start = searchScore("test", { title: "Testing a bunch" });
    const wordStart = searchScore("test", { title: "This is a test" });
    const inside = searchScore("test", { title: "Latest notes" });

    expect(start).toBe(1);
    expect(wordStart).toBeLessThan(start);
    expect(inside).toBeGreaterThan(0);
    expect(inside).toBeLessThan(wordStart);
  });

  it("treats a camelCase hump as the start of a word", () => {
    expect(searchScore("debounce", { title: "useDebounce hook" })).toBe(searchScore("hook", { title: "useDebounce hook" }));
  });

  it("rejects letters scattered through the title or the preview", () => {
    expect(searchScore("test", { title: "Context provider and compound components" })).toBe(0);
    expect(
      searchScore("test", { title: "Find and kill the process on a port", preview: "lsof -i :3000 to see what holds a port" })
    ).toBe(0);
  });

  it("matches the preview only at the start of a word", () => {
    expect(searchScore("reset", { title: "Undo", preview: "git reset --soft HEAD~1" })).toBeGreaterThan(0);
    expect(searchScore("test", { title: "Notes", preview: "the latest release" })).toBe(0);
  });

  it("ranks the title above tags, tags above the type, the type above the preview", () => {
    const title = searchScore("react", { title: "React hooks" });
    const tag = searchScore("react", { title: "Hooks", tags: ["react"] });
    const tagInside = searchScore("act", { title: "Hooks", tags: ["react"] });
    const type = searchScore("snip", { title: "Hooks", type: "Snippet" });
    const preview = searchScore("react", { title: "Hooks", preview: "import react" });

    expect(title).toBeGreaterThan(tag);
    expect(tag).toBeGreaterThan(tagInside);
    expect(tagInside).toBe(type);
    expect(type).toBeGreaterThan(preview);
  });

  it("forgives a typo in a title word of 4 letters or more, ranked below every real match", () => {
    const typo = searchScore("dockr", { title: "Docker documentation" });

    expect(typo).toBeGreaterThan(0);
    expect(typo).toBeLessThan(searchScore("docker", { title: "Notes", preview: "docker compose up" }));
    expect(searchScore("dkr", { title: "Docker documentation" })).toBe(0);
  });

  it("matches each word on its own, in any order, and needs every word to match", () => {
    const fields = { title: "Undo last commit", preview: "git reset --soft HEAD~1" };

    expect(searchScore("soft reset", fields)).toBeGreaterThan(0);
    expect(searchScore("  soft   reset ", fields)).toBe(searchScore("soft reset", fields));
    expect(searchScore("reset zzzz", fields)).toBe(0);
  });

  it("is 0 for a blank search", () => {
    expect(searchScore("   ", { title: "Soft reset" })).toBe(0);
  });
});

describe("rankResults", () => {
  const entries = [{ name: "Deploy notes" }, { name: "DevOps" }, { name: "React Patterns" }];

  it("keeps every result, in order, for an empty or blank search", () => {
    expect(rankResults(entries, "  ", titled).map(({ result }) => result.name)).toEqual([
      "Deploy notes",
      "DevOps",
      "React Patterns",
    ]);
  });

  it("drops results that don't match and puts the best match first", () => {
    const ranked = rankResults([{ name: "Notes on devops" }, ...entries], "devops", titled);

    expect(ranked.map(({ result }) => result.name)).toEqual(["DevOps", "Notes on devops"]);
  });

  it("keeps the given order between results with the same score", () => {
    const twins = [{ name: "Notes", id: 1 }, { name: "Notes", id: 2 }];

    expect(rankResults(twins, "notes", titled).map(({ result }) => result.id)).toEqual([1, 2]);
  });
});

describe("itemSearchFields", () => {
  it("gives the title, tags, type name and preview", () => {
    const item = searchItem({ title: "Soft reset", preview: "git reset --soft HEAD~1", tags: ["git"], type: "command" });

    expect(itemSearchFields(item)).toEqual({
      title: "Soft reset",
      tags: ["git"],
      type: "Command",
      preview: "git reset --soft HEAD~1",
    });
  });

  it("uses a generic type name for custom types", () => {
    expect(itemSearchFields(searchItem({ title: "Template", type: null })).type).toBe("Item");
  });
});
