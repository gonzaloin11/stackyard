import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { errorResponse } from "@/lib/api-response";
import { cancelActiveSubscriptions, syncStripeCustomer } from "@/lib/billing";
import { getStripe } from "@/lib/stripe";

// Events that can change whether a customer has Pro. Each one only names the customer: the sync
// reads the current subscription from Stripe, so the event's own payload is never applied.
const SYNCED_EVENTS: ReadonlySet<string> = new Set<Stripe.Event.Type>([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

// The customer id, whether Stripe sent it as an id or an expanded object
function customerIdOf(event: Stripe.Event): string | null {
  const { customer } = event.data.object as { customer?: string | { id: string } | null };
  if (!customer) return null;
  return typeof customer === "string" ? customer : customer.id;
}

const received = () => NextResponse.json({ received: true });

// Stripe's subscription events. No session check: the signature authenticates the request, and
// the proxy doesn't match this path. Any non-2xx answer makes Stripe retry the event.
export async function POST(request: Request) {
  // Read before any try: the signature covers the raw body exactly as sent, never parsed JSON
  const signature = request.headers.get("stripe-signature");
  const payload = await request.text();

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  // Checked before the signature, so a missing key isn't reported as a bad signature
  if (!secret || !process.env.STRIPE_SECRET_KEY) return errorResponse("Webhook not configured", 500);
  if (!signature) return errorResponse("Missing signature", 400);

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return errorResponse("Invalid signature", 400);
  }

  if (!SYNCED_EVENTS.has(event.type)) return received();
  const customerId = customerIdOf(event);
  if (!customerId) return received();

  try {
    const result = await syncStripeCustomer(customerId);
    // The account was deleted: nothing to update. Anything that can still charge (a Checkout paid
    // after deletion) is canceled; the deleted event that follows finds nothing left.
    if (result === "no-user") {
      console.warn("Stripe webhook: no user holds this customer", { type: event.type, id: event.id });
      await cancelActiveSubscriptions(customerId);
    }
    return received();
  } catch (error) {
    console.error("Stripe webhook sync failed", error);
    return errorResponse("Sync failed", 500);
  }
}
