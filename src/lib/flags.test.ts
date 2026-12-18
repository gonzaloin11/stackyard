import { afterEach, describe, expect, it, vi } from "vitest";
import { isEmailVerificationEnabled, isFeatureGatingEnabled } from "@/lib/flags";

describe("isEmailVerificationEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is off only when the variable is exactly "false"', () => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "false");

    expect(isEmailVerificationEnabled()).toBe(false);
  });

  it.each(["true", "", "0", "False", "flase"])('stays on for "%s"', (value) => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", value);

    expect(isEmailVerificationEnabled()).toBe(true);
  });

  it("stays on when the variable is unset", () => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", undefined);

    expect(isEmailVerificationEnabled()).toBe(true);
  });
});

describe("isFeatureGatingEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is off only when the variable is exactly "false"', () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", "false");

    expect(isFeatureGatingEnabled()).toBe(false);
  });

  it.each(["true", "", "0", "False", "flase"])('stays on for "%s"', (value) => {
    vi.stubEnv("FEATURE_GATING_ENABLED", value);

    expect(isFeatureGatingEnabled()).toBe(true);
  });

  it("stays on when the variable is unset", () => {
    vi.stubEnv("FEATURE_GATING_ENABLED", undefined);

    expect(isFeatureGatingEnabled()).toBe(true);
  });
});
