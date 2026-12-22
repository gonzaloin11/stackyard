"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import type { BillingActionState } from "@/actions/billing";
import { IDLE_ACTION_STATE } from "@/lib/action-state";

const UNREACHABLE: BillingActionState = { success: false, data: null, error: "Couldn't reach billing. Try again." };

// A form whose action redirects to Stripe (Checkout or the billing portal). A success never comes
// back; a failure, or a request that never reached the server, comes back as the form's error.
export function useBillingRedirectAction(run: (formData: FormData) => Promise<BillingActionState>) {
  return useActionState(async (_previous: BillingActionState, formData: FormData) => {
    try {
      return await run(formData);
    } catch (error) {
      // The redirect to Stripe must go through; a network or server failure stays on the page
      unstable_rethrow(error);
      return UNREACHABLE;
    }
  }, IDLE_ACTION_STATE);
}
