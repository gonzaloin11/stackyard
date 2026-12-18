import type { BillingPeriod } from "@/lib/constants/home";

const PRICE_ENV: Record<BillingPeriod, string> = {
  monthly: "STRIPE_PRICE_ID_MONTHLY",
  yearly: "STRIPE_PRICE_ID_YEARLY",
};

// The Stripe price for a billing period. Read at call time, so a missing value fails the checkout, not the build.
export function priceIdFor(period: BillingPeriod): string {
  const priceId = process.env[PRICE_ENV[period]];
  if (!priceId) throw new Error(`${PRICE_ENV[period]} is not set`);
  return priceId;
}

// The billing period of a stored price, for the Billing card; null for a price this app doesn't sell
export function periodForPrice(priceId: string | null): BillingPeriod | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_ID_MONTHLY) return "monthly";
  if (priceId === process.env.STRIPE_PRICE_ID_YEARLY) return "yearly";
  return null;
}
