import { CHECKOUT_CANCELED_MESSAGE } from "@/lib/billing-display";

// Shown after the user leaves Stripe Checkout without paying (?checkout=canceled)
export function CheckoutCanceledNotice() {
  return (
    <p role="status" className="rounded-lg border px-3 py-2 text-sm text-muted-foreground">
      {CHECKOUT_CANCELED_MESSAGE}
    </p>
  );
}
