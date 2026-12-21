"use client";

import { Loader2 } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { startCheckout, type BillingActionState } from "@/actions/billing";
import { FormAlert } from "@/components/auth/FormAlert";
import { useBillingPeriod } from "@/components/home/BillingPeriod";
import { Button } from "@/components/ui/button";
import { PRO_PRICES } from "@/lib/constants/home";

const INITIAL_STATE: BillingActionState = { success: false, data: null, error: null };
const UNREACHABLE: BillingActionState = { success: false, data: null, error: "Couldn't reach billing. Try again." };

// The Pro card's button on /upgrade: starts Stripe Checkout for the period picked in the toggle.
// The period travels in the form, so the action reads the value shown when it was submitted.
// A success never comes back: the action redirects to Stripe.
export function UpgradeCheckoutForm() {
  const { period } = useBillingPeriod();
  const price = PRO_PRICES[period];
  const [state, formAction, isPending] = useActionState(
    async (_previous: BillingActionState, formData: FormData) => {
      try {
        return await startCheckout(formData.get("period"), "upgrade");
      } catch (error) {
        // The redirect to Stripe must go through; a network or server failure stays on the page
        unstable_rethrow(error);
        return UNREACHABLE;
      }
    },
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="mt-auto grid gap-3">
      <input type="hidden" name="period" value={period} />
      <Button type="submit" size="lg" disabled={isPending} className="w-full">
        {isPending && <Loader2 aria-hidden className="animate-spin" />}
        Upgrade for {price.amount} {price.per}
      </Button>
      {/* Hidden while an attempt runs, so each answer mounts a new alert and is announced again */}
      {state.error && !isPending && <FormAlert message={state.error} />}
    </form>
  );
}
