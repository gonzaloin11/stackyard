import { describe, expect, it } from "vitest";
import { DEFAULT_SIGN_IN_REDIRECT, safeCallbackUrl } from "@/lib/auth-redirect";

describe("safeCallbackUrl", () => {
  it("keeps a same-origin path with its query string", () => {
    expect(safeCallbackUrl("/dashboard?tab=pinned")).toBe("/dashboard?tab=pinned");
  });

  it.each([undefined, null, 42, "", "dashboard", "https://evil.com", "//evil.com", "/\\evil.com"])(
    "falls back to the dashboard for %j",
    (value) => {
      expect(safeCallbackUrl(value)).toBe(DEFAULT_SIGN_IN_REDIRECT);
    },
  );
});
