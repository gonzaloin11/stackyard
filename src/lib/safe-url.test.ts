import { describe, expect, it } from "vitest";
import { safeExternalUrl } from "@/lib/safe-url";

describe("safeExternalUrl", () => {
  it.each(["https://nextjs.org/docs", "http://localhost:3000/dashboard"])("keeps %s", (url) => {
    expect(safeExternalUrl(url)).toBe(url);
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://example.com/file",
    "not a url",
    "",
  ])("refuses %s", (url) => {
    expect(safeExternalUrl(url)).toBeNull();
  });

  it("returns null for no url", () => {
    expect(safeExternalUrl(null)).toBeNull();
  });
});
