import { describe, expect, it } from "vitest";
import {
  favoritesSortHref,
  parseFavoritesSort,
  sortFavoriteCollections,
  sortFavoriteItems,
} from "@/lib/favorites-sort";
import type { FavoriteCollection } from "@/types/collections";
import type { ItemSummary } from "@/types/items";

function item(id: string, title: string, type: ItemSummary["type"]): ItemSummary {
  return {
    id,
    title,
    description: null,
    type,
    tags: [],
    isFavorite: true,
    isPinned: false,
    lastUsedAt: null,
    updatedAt: new Date("2026-12-10T10:00:00Z"),
  };
}

function collection(id: string, name: string): FavoriteCollection {
  return { id, name, itemCount: 0, updatedAt: new Date("2026-12-10T10:00:00Z") };
}

// Newest edit first, as the queries return them
const ITEMS = [
  item("1", "zsh aliases", "command"),
  item("2", "Auth hook", "snippet"),
  item("3", "docker cheatsheet", "note"),
  item("4", "Custom thing", null),
  item("5", "Bug report prompt", "prompt"),
  item("6", "api docs", "snippet"),
];

const titles = (list: { title: string }[]) => list.map((entry) => entry.title);

describe("parseFavoritesSort", () => {
  it("accepts each sort", () => {
    expect(parseFavoritesSort("newest")).toBe("newest");
    expect(parseFavoritesSort("a-z")).toBe("a-z");
    expect(parseFavoritesSort("z-a")).toBe("z-a");
    expect(parseFavoritesSort("type")).toBe("type");
  });

  it("falls back to newest for a missing or unknown value", () => {
    expect(parseFavoritesSort(undefined)).toBe("newest");
    expect(parseFavoritesSort("")).toBe("newest");
    expect(parseFavoritesSort("oldest")).toBe("newest");
  });

  it("reads the first value of a repeated parameter", () => {
    expect(parseFavoritesSort(["z-a", "a-z"])).toBe("z-a");
  });
});

describe("favoritesSortHref", () => {
  it("leaves newest, the default, out of the URL", () => {
    expect(favoritesSortHref("newest")).toBe("/favorites");
  });

  it("puts any other sort in ?sort", () => {
    expect(favoritesSortHref("a-z")).toBe("/favorites?sort=a-z");
    expect(favoritesSortHref("type")).toBe("/favorites?sort=type");
  });
});

describe("sortFavoriteItems", () => {
  it("keeps the query's newest-first order for newest", () => {
    expect(titles(sortFavoriteItems(ITEMS, "newest"))).toEqual(titles(ITEMS));
  });

  it("sorts A to Z ignoring case", () => {
    expect(titles(sortFavoriteItems(ITEMS, "a-z"))).toEqual([
      "api docs",
      "Auth hook",
      "Bug report prompt",
      "Custom thing",
      "docker cheatsheet",
      "zsh aliases",
    ]);
  });

  it("sorts Z to A", () => {
    expect(titles(sortFavoriteItems(ITEMS, "z-a"))).toEqual([
      "zsh aliases",
      "docker cheatsheet",
      "Custom thing",
      "Bug report prompt",
      "Auth hook",
      "api docs",
    ]);
  });

  it("orders numbers in titles naturally", () => {
    const list = [item("a", "Step 10", "note"), item("b", "Step 2", "note")];

    expect(titles(sortFavoriteItems(list, "a-z"))).toEqual(["Step 2", "Step 10"]);
  });

  it("groups by type in the sidebar's order, custom types last, newest first within a type", () => {
    expect(titles(sortFavoriteItems(ITEMS, "type"))).toEqual([
      "Auth hook",
      "api docs",
      "Bug report prompt",
      "zsh aliases",
      "docker cheatsheet",
      "Custom thing",
    ]);
  });

  it("returns a new array and leaves the input alone", () => {
    const input = [...ITEMS];
    const sorted = sortFavoriteItems(input, "a-z");

    expect(sorted).not.toBe(input);
    expect(input).toEqual(ITEMS);
  });
});

describe("sortFavoriteCollections", () => {
  const COLLECTIONS = [collection("1", "react"), collection("2", "DevOps"), collection("3", "AI Workflows")];
  const names = (list: FavoriteCollection[]) => list.map((entry) => entry.name);

  it("sorts by name A to Z and Z to A ignoring case", () => {
    expect(names(sortFavoriteCollections(COLLECTIONS, "a-z"))).toEqual(["AI Workflows", "DevOps", "react"]);
    expect(names(sortFavoriteCollections(COLLECTIONS, "z-a"))).toEqual(["react", "DevOps", "AI Workflows"]);
  });

  it("keeps newest first for newest and for type, since collections have no type", () => {
    expect(names(sortFavoriteCollections(COLLECTIONS, "newest"))).toEqual(names(COLLECTIONS));
    expect(names(sortFavoriteCollections(COLLECTIONS, "type"))).toEqual(names(COLLECTIONS));
  });
});
