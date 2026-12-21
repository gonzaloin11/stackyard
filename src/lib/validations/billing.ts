import { z } from "zod";

export const billingPeriodSchema = z.enum(["monthly", "yearly"], { error: "Choose monthly or yearly" });

// The page a checkout started from, where Stripe sends a canceled checkout back to. A name, never
// a URL, so the redirect target stays one of the app's own pages.
export const checkoutSourceSchema = z.enum(["upgrade", "settings"]).default("settings");

export type CheckoutSource = z.infer<typeof checkoutSourceSchema>;
