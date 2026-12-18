import { describe, expect, it } from "vitest";
import { billingPeriodSchema } from "@/lib/validations/billing";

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
