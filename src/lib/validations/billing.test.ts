import { describe, expect, it } from "vitest";
import { billingPeriodSchema, checkoutSourceSchema } from "@/lib/validations/billing";

describe("billingPeriodSchema", () => {
  it.each(["monthly", "yearly"])('accepts "%s"', (period) => {
    expect(billingPeriodSchema.parse(period)).toBe(period);
  });

  it.each(["weekly", "Monthly", "", null, undefined, 8])("refuses %s", (period) => {
    const result = billingPeriodSchema.safeParse(period);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose monthly or yearly");
  });
});

describe("checkoutSourceSchema", () => {
  it.each(["upgrade", "settings"])('accepts "%s"', (source) => {
    expect(checkoutSourceSchema.parse(source)).toBe(source);
  });

  it("defaults to settings when no source is sent", () => {
    expect(checkoutSourceSchema.parse(undefined)).toBe("settings");
  });

  it.each(["/upgrade", "https://evil.test", "", null, 1])("refuses %s", (source) => {
    expect(checkoutSourceSchema.safeParse(source).success).toBe(false);
  });
});
