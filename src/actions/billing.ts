"use server";

import { redirect } from "next/navigation";
import { getAppUrl } from "@/lib/app-url";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { ensureStripeCustomer, liveSubscriptionState } from "@/lib/billing";
import { priceIdFor } from "@/lib/billing-prices";
import { getBillingUser } from "@/lib/db/users";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { getStripe } from "@/lib/stripe";
import { billingPeriodSchema } from "@/lib/validations/billing";

// What the Billing card's buttons get back; a success never arrives, since it redirects to Stripe
export interface BillingActionState {
  success: boolean;
  data: null;
  error: string | null;
}

function failure(error: string): BillingActionState {
  return { success: false, data: null, error };
}

const ALREADY_PRO = "You already have Pro. Use Manage billing to change your plan.";
const PAYMENT_PENDING = "Your last Pro payment is still pending. Finish it, or try again once it expires (within a day).";

// Neither action writes isPro or any stripe* column: only the webhook does (Security rule 5)

// Sends the user to Stripe Checkout for a monthly or yearly Pro subscription. Bound per button
// (startCheckout.bind(null, "monthly")), which then calls it with no other arguments.
export async function startCheckout(period: unknown): Promise<BillingActionState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = billingPeriodSchema.safeParse(period);
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Choose monthly or yearly");

  // Every click creates a session in Stripe
  const limit = await checkRateLimit("billing", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  let url: string;
  try {
    const user = await getBillingUser(userId);
    // The session outlived the account (deleted elsewhere)
    if (!user) return failure(SIGNED_OUT_MESSAGE);
    if (user.isDemo) return failure("The shared demo account can't subscribe.");
    // A second subscription would charge twice; plan changes go through the portal. Stripe is
    // asked too: a subscription paid moments ago may not have reached the webhook yet.
    if (user.isPro) return failure(ALREADY_PRO);
    if (user.stripeCustomerId) {
      const state = await liveSubscriptionState(user.stripeCustomerId);
      if (state === "live") return failure(ALREADY_PRO);
      if (state === "incomplete") return failure(PAYMENT_PENDING);
    }

    const customer = await ensureStripeCustomer(user);
    const appUrl = getAppUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: user.id,
      line_items: [{ price: priceIdFor(parsed.data), quantity: 1 }],
      // Lets the Dashboard (and a future support tool) tie a subscription to its user
      subscription_data: { metadata: { userId: user.id } },
      success_url: `${appUrl}/settings?checkout=success#billing`,
      cancel_url: `${appUrl}/settings?checkout=canceled#billing`,
    });
    if (!session.url) throw new Error("Checkout session has no URL");
    url = session.url;
  } catch (error) {
    console.error("Starting checkout failed", error);
    return failure("Couldn't start checkout. Try again.");
  }

  // Outside the try: redirect works by throwing
  redirect(url);
}

// Sends a subscriber to Stripe's Customer Portal: card, invoices, plan switch, cancel
export async function openBillingPortal(): Promise<BillingActionState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const limit = await checkRateLimit("billing", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  let url: string;
  try {
    const user = await getBillingUser(userId);
    if (!user) return failure(SIGNED_OUT_MESSAGE);
    if (!user.stripeCustomerId) return failure("There's no billing account to manage yet.");

    const session = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getAppUrl()}/settings#billing`,
    });
    url = session.url;
  } catch (error) {
    console.error("Opening the billing portal failed", error);
    return failure("Couldn't open billing. Try again.");
  }

  redirect(url);
}
