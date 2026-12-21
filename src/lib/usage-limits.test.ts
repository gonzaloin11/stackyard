import { afterEach, describe, expect, it, vi } from "vitest";
import { FREE_LIMITS } from "@/lib/constants/limits";
import { hasProAccess, PlanLimitError } from "@/lib/usage-limits";

describe("hasProAccess", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is true for a Pro user with gating on", () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", "true");

    expect(hasProAccess(true)).toBe(true);
  });

  it("is true for a Pro user with gating off", () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", "false");

    expect(hasProAccess(true)).toBe(true);
  });

  it("is false for a Free user with gating on", () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", "true");

    expect(hasProAccess(false)).toBe(false);
  });

  it("is true for a Free user with gating off", () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", "false");

    expect(hasProAccess(false)).toBe(true);
  });

  it("treats an unset FEATURE_GATING_ENABLED as gating on", () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", undefined);

    expect(hasProAccess(false)).toBe(false);
  });
});

describe("PlanLimitError", () => {
  it("is an Error that names its limit", () => {
    const error = new PlanLimitError("items");

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("PlanLimitError");
    expect(error.limit).toBe("items");
  });

  it("states the item limit from FREE_LIMITS", () => {
    expect(new PlanLimitError("items").message).toBe(
      `Free accounts hold up to ${FREE_LIMITS.items} items. Upgrade to Pro for unlimited items.`,
    );
  });

  it("states the collection limit from FREE_LIMITS", () => {
    expect(new PlanLimitError("collections").message).toBe(
      `Free accounts hold up to ${FREE_LIMITS.collections} collections. Upgrade to Pro for unlimited collections.`,
    );
  });

  it("says files and images are a Pro feature", () => {
    expect(new PlanLimitError("files").message).toBe(
      "Files and images are a Pro feature. Upgrade to Pro to upload them.",
    );
  });

  it("says AI features are part of Pro", () => {
    expect(new PlanLimitError("ai").message).toBe("AI features are part of Pro. Upgrade to Pro to use them.");
  });

  it("uses the limits the spec names", () => {
    expect(FREE_LIMITS).toEqual({ items: 50, collections: 3 });
  });
});
