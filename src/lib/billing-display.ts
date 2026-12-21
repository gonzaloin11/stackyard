import { periodForPrice } from "@/lib/billing-prices";
import type { BillingPeriod } from "@/lib/constants/home";
import type { BillingUser } from "@/lib/db/users";

type BillingFields = Pick<
  BillingUser,
  "isPro" | "stripePriceId" | "stripeSubscriptionStatus" | "stripeCurrentPeriodEnd" | "stripeCancelAt"
>;

// What the Billing card shows. period is null for a price this app doesn't sell.
export type BillingCardState =
  | { kind: "free" }
  | { kind: "renewing"; period: BillingPeriod | null; renewsOn: Date | null }
  | { kind: "canceling"; endsOn: Date }
  | { kind: "past-due"; period: BillingPeriod | null };

// Reads the columns the webhook keeps in sync; isPro decides Free or Pro, so a subscription that
// ended shows the Free state whatever its stored status
export function billingCardState(user: BillingFields): BillingCardState {
  if (!user.isPro) return { kind: "free" };
  const period = periodForPrice(user.stripePriceId);
  // past_due keeps Pro while Stripe retries the card
  if (user.stripeSubscriptionStatus === "past_due") return { kind: "past-due", period };
  if (user.stripeCancelAt) return { kind: "canceling", endsOn: user.stripeCancelAt };
  return { kind: "renewing", period, renewsOn: user.stripeCurrentPeriodEnd };
}

export type CheckoutNotice = "success" | "canceled";

// Shown on the page a canceled checkout returns to (Settings or /upgrade)
export const CHECKOUT_CANCELED_MESSAGE = "Checkout canceled. You weren't charged.";

// The ?checkout= value Stripe Checkout returns with; anything else shows no notice
export function checkoutNotice(value: string | string[] | undefined): CheckoutNotice | null {
  return value === "success" || value === "canceled" ? value : null;
}
