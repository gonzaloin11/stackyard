import { describe, expect, it } from "vitest";
import {
  CREATABLE_TYPE_SLUGS,
  ITEM_TYPE_META,
  ITEM_TYPE_ROUTE_SEGMENTS,
  typeFromRouteSegment,
} from "@/lib/constants/item-types";

describe("typeFromRouteSegment", () => {
  it("maps each plural route segment to its system type", () => {
    expect(typeFromRouteSegment("snippets")).toBe("snippet");
    expect(typeFromRouteSegment("notes")).toBe("note");
    expect(typeFromRouteSegment("images")).toBe("image");
  });

  it("returns null for singular slugs, unknown and differently cased segments", () => {
    expect(typeFromRouteSegment("snippet")).toBeNull();
    expect(typeFromRouteSegment("widgets")).toBeNull();
    expect(typeFromRouteSegment("Snippets")).toBeNull();
    expect(typeFromRouteSegment("")).toBeNull();
  });

  it("lists one segment per system type, each mapping back to it", () => {
    expect(ITEM_TYPE_ROUTE_SEGMENTS).toHaveLength(7);
    for (const segment of ITEM_TYPE_ROUTE_SEGMENTS) {
      expect(typeFromRouteSegment(segment)).not.toBeNull();
    }
  });
});

describe("CREATABLE_TYPE_SLUGS", () => {
  it("offers every system type, files and images included", () => {
    expect(CREATABLE_TYPE_SLUGS).toEqual(["snippet", "prompt", "command", "note", "link", "file", "image"]);
    expect(CREATABLE_TYPE_SLUGS.filter((slug) => ITEM_TYPE_META[slug].proOnly)).toEqual(["file", "image"]);
  });
});
