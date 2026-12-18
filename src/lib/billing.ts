import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

type SubscriptionStatus = Stripe.Subscription.Status;

// past_due doesn't keep Pro: a failed renewal ends Pro until the card is fixed
const PRO_STATUSES: ReadonlySet<SubscriptionStatus> = new Set(["active", "trialing"]);
// Subscriptions that can never charge again
const ENDED_STATUSES: ReadonlySet<SubscriptionStatus> = new Set(["canceled", "incomplete_expired"]);

export function isProStatus(status: SubscriptionStatus): boolean {
  return PRO_STATUSES.has(status);
}

export interface BillingState {
  isPro: boolean;
  stripeSubscriptionId: string | null;
  stripeSubscriptionStatus: string | null;
  stripePriceId: string | null;
  stripeCurrentPeriodEnd: Date | null;
  stripeCancelAt: Date | null;
}

const NO_SUBSCRIPTION: BillingState = {
  isPro: false,
  stripeSubscriptionId: null,
  stripeSubscriptionStatus: null,
  stripePriceId: null,
  stripeCurrentPeriodEnd: null,
  stripeCancelAt: null,
};

const fromUnix = (seconds: number) => new Date(seconds * 1000);

// Stripe lists newest first. A subscription that grants Pro wins, then one that hasn't ended
// (a past_due one over a newer abandoned checkout), then the newest.
export function pickCurrentSubscription(subscriptions: Stripe.Subscription[]): Stripe.Subscription | null {
  return (
    subscriptions.find((subscription) => isProStatus(subscription.status)) ??
    subscriptions.find((subscription) => !ENDED_STATUSES.has(subscription.status)) ??
    subscriptions[0] ??
    null
  );
}

// Since API 2025-03-31.basil the billing period lives on the subscription item, not the subscription
export function billingStateFrom(subscription: Stripe.Subscription | null): BillingState {
  if (!subscription) return NO_SUBSCRIPTION;
  const item = subscription.items.data[0];
  return {
    isPro: isProStatus(subscription.status),
    stripeSubscriptionId: subscription.id,
    stripeSubscriptionStatus: subscription.status,
    stripePriceId: item?.price.id ?? null,
    stripeCurrentPeriodEnd: item ? fromUnix(item.current_period_end) : null,
    stripeCancelAt: subscription.cancel_at ? fromUnix(subscription.cancel_at) : null,
  };
}

// Copies the customer's current subscription from Stripe onto their user row. Reads Stripe instead
// of trusting the event payload, so duplicate, late or out-of-order events all write the same row.
// "no-user" when no user holds this customer (the account was deleted): the caller still answers 200.
export async function syncStripeCustomer(customerId: string): Promise<"synced" | "no-user"> {
  const { data } = await getStripe().subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const { count } = await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: billingStateFrom(pickCurrentSubscription(data)),
  });
  return count > 0 ? "synced" : "no-user";
}

interface CustomerOwner {
  id: string;
  email: string;
  stripeCustomerId: string | null;
}

// The user's Stripe customer, created on their first checkout. The idempotency key makes two
// parallel checkouts get the same customer; updateMany only fills an empty column, so neither
// overwrites the other.
export async function ensureStripeCustomer(user: CustomerOwner): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await getStripe().customers.create(
    { email: user.email, metadata: { userId: user.id } },
    { idempotencyKey: `devstash-customer-${user.id}` },
  );
  await prisma.user.updateMany({
    where: { id: user.id, stripeCustomerId: null },
    data: { stripeCustomerId: customer.id },
  });
  return customer.id;
}

// Cancels, at once, every subscription that can still charge (past_due and unpaid included, since
// they aren't Pro but Stripe keeps retrying them), for account deletion. Throws on a Stripe error so
// the caller keeps the account rather than leaving a card being charged.
export async function cancelActiveSubscriptions(customerId: string): Promise<void> {
  const stripe = getStripe();
  const { data } = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const live = data.filter((subscription) => !ENDED_STATUSES.has(subscription.status));
  await Promise.all(live.map((subscription) => stripe.subscriptions.cancel(subscription.id)));
}
