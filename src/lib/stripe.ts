import Stripe from "stripe";

let client: Stripe | undefined;

// Created on first use, so importing this module (a build collecting page data) never needs the key.
// No apiVersion: the SDK pins the version its types were written for.
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client = new Stripe(key, { maxNetworkRetries: 2, timeout: 10_000 });
  return client;
}
