import { describe, expect, it } from "vitest";
import { groupItemsByType } from "@/lib/collection-sections";
import type { SystemTypeSlug } from "@/lib/constants/item-types";

function item(id: string, type: SystemTypeSlug | null) {
  return { id, type };
}

describe("groupItemsByType", () => {
  it("returns no sections for an empty collection", () => {
    expect(groupItemsByType([])).toEqual([]);
  });

  it("orders sections by the sidebar's type order with custom types last", () => {
    const items = [item("1", null), item("2", "file"), item("3", "image"), item("4", "snippet"), item("5", "link")];

    expect(groupItemsByType(items).map((section) => section.type)).toEqual([
      "snippet",
      "link",
      "file",
      "image",
      null,
    ]);
  });

  it("keeps the items' order inside each section", () => {
    const items = [item("a", "note"), item("b", "snippet"), item("c", "note"), item("d", "note")];

    expect(groupItemsByType(items)).toEqual([
      { type: "snippet", items: [item("b", "snippet")] },
      { type: "note", items: [item("a", "note"), item("c", "note"), item("d", "note")] },
    ]);
  });

  it("skips types with no items", () => {
    const sections = groupItemsByType([item("1", "prompt")]);

    expect(sections).toEqual([{ type: "prompt", items: [item("1", "prompt")] }]);
  });
});
