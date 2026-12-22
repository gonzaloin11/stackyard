import { describe, expect, it } from "vitest";
import { pluralize } from "@/lib/pluralize";

describe("pluralize", () => {
  it("uses the plural for zero", () => {
    expect(pluralize(0, "item")).toBe("0 items");
  });

  it("uses the singular for one", () => {
    expect(pluralize(1, "item")).toBe("1 item");
  });

  it("uses the plural for more than one", () => {
    expect(pluralize(2, "collection")).toBe("2 collections");
  });

  it("takes a custom plural", () => {
    expect(pluralize(3, "entry", "entries")).toBe("3 entries");
    expect(pluralize(1, "entry", "entries")).toBe("1 entry");
  });
});
