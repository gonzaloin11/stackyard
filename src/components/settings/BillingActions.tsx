"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import type { BillingActionState } from "@/actions/billing";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import { useBillingRedirectAction } from "@/hooks/use-billing-redirect-action";
import { IDLE_ACTION_STATE } from "@/lib/action-state";

export interface BillingAction {
  id: string;
  label: string;
  // A price or saving under the label, such as "$8 / month"
  detail?: string;
  variant: "default" | "outline";
  // A server action bound on the server (startCheckout.bind(null, "monthly")); redirects to Stripe
  run: () => Promise<BillingActionState>;
}

interface BillingActionsProps {
  actions: BillingAction[];
}

// The Billing card's buttons, in one form: the clicked button's id picks the action. Every
// button is disabled while one runs (a double click can't start two checkouts), and an error
// shows under the row. A success never comes back: the action redirects to Stripe.
export function BillingActions({ actions }: BillingActionsProps) {
  const [state, formAction, isPending] = useBillingRedirectAction(async (formData) => {
    const chosen = actions.find((action) => action.id === formData.get("action"));
    return chosen ? chosen.run() : IDLE_ACTION_STATE;
  });

  return (
    <form action={formAction} className="grid gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        {actions.map((action) => (
          <BillingActionButton key={action.id} action={action} />
        ))}
      </div>
      {/* Hidden while an attempt runs, so each answer mounts a new alert and is announced again */}
      {state.error && !isPending && <FormAlert message={state.error} />}
    </form>
  );
}

function BillingActionButton({ action }: { action: BillingAction }) {
  const { pending, data } = useFormStatus();
  const isRunning = pending && data?.get("action") === action.id;

  return (
    <Button
      type="submit"
      name="action"
      value={action.id}
      variant={action.variant}
      disabled={pending}
      className="h-auto min-h-9 flex-col gap-0.5 py-2 sm:flex-1"
    >
      <span className="flex items-center gap-1.5">
        {isRunning && <Loader2 aria-hidden className="animate-spin" />}
        {action.label}
      </span>
      {action.detail && <span className="text-xs font-normal opacity-80">{action.detail}</span>}
    </Button>
  );
}
