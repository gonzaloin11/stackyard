import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { billingCardState, checkoutNotice } from "@/lib/billing-display";

const PERIOD_END = new Date("2027-01-18T12:00:00Z");
const FREE = {
  isPro: false,
  stripePriceId: null,
  stripeSubscriptionStatus: null,
  stripeCurrentPeriodEnd: null,
  stripeCancelAt: null,
};
const PRO = {
  isPro: true,
  stripePriceId: "price_monthly",
  stripeSubscriptionStatus: "active",
  stripeCurrentPeriodEnd: PERIOD_END,
  stripeCancelAt: null,
};

describe("billingCardState", () => {
  beforeEach(() => {
    vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_monthly");
    vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_yearly");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is free without Pro", () => {
    expect(billingCardState(FREE)).toEqual({ kind: "free" });
  });

  it("is free for a canceled subscription that no longer grants Pro", () => {
    expect(billingCardState({ ...FREE, stripeSubscriptionStatus: "canceled", stripeCancelAt: PERIOD_END })).toEqual({
      kind: "free",
    });
  });

  it("renews with the period of the stored price and its end date", () => {
    expect(billingCardState(PRO)).toEqual({ kind: "renewing", period: "monthly", renewsOn: PERIOD_END });
    expect(billingCardState({ ...PRO, stripePriceId: "price_yearly" })).toEqual({
      kind: "renewing",
      period: "yearly",
      renewsOn: PERIOD_END,
    });
  });

  it("has no period for a price this app doesn't sell", () => {
    expect(billingCardState({ ...PRO, stripePriceId: "price_legacy" })).toMatchObject({ period: null });
  });

  it("ends on the cancel date once canceled in the portal", () => {
    const cancelAt = new Date("2027-01-18T12:00:00Z");

    expect(billingCardState({ ...PRO, stripeCancelAt: cancelAt })).toEqual({ kind: "canceling", endsOn: cancelAt });
  });

  it("flags a failed payment while Stripe retries", () => {
    expect(billingCardState({ ...PRO, stripeSubscriptionStatus: "past_due" })).toEqual({
      kind: "past-due",
      period: "monthly",
    });
  });
});

describe("checkoutNotice", () => {
  it.each(["success", "canceled"] as const)("reads %s", (value) => {
    expect(checkoutNotice(value)).toBe(value);
  });

  it.each([undefined, "", "paid", ["success", "canceled"]])("ignores %j", (value) => {
    expect(checkoutNotice(value)).toBeNull();
  });
});
