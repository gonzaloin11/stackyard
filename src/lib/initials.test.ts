import { describe, expect, it } from "vitest";
import { getInitials } from "@/lib/initials";

describe("getInitials", () => {
  it("takes the first letter of the first two words", () => {
    expect(getInitials("Brad Traversy")).toBe("BT");
  });

  it("ignores extra words and whitespace", () => {
    expect(getInitials("  ada   king lovelace ")).toBe("AK");
  });

  it("uses one letter for a single-word name", () => {
    expect(getInitials("gonzalo")).toBe("G");
  });

  it("falls back to the email's first letter when there is no name", () => {
    expect(getInitials(null, "demo@devstash.io")).toBe("D");
    expect(getInitials("   ", "demo@devstash.io")).toBe("D");
  });

  it("returns a placeholder when there is neither name nor email", () => {
    expect(getInitials(undefined, undefined)).toBe("?");
  });
});
