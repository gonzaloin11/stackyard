import { openBillingPortal, startCheckout } from "@/actions/billing";
import { FormAlert } from "@/components/auth/FormAlert";
import { BillingActions, type BillingAction } from "@/components/settings/BillingActions";
import { ScrollToHash } from "@/components/shared/ScrollToHash";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { billingCardState, CHECKOUT_CANCELED_MESSAGE, checkoutNotice, type BillingCardState } from "@/lib/billing-display";
import { PRO_PRICES, YEARLY_DISCOUNT_PERCENT, type BillingPeriod } from "@/lib/constants/home";
import { FREE_LIMITS } from "@/lib/constants/limits";
import { mediumDateFormat } from "@/lib/date-format";
import type { BillingUser } from "@/lib/db/users";

const UPGRADE_ACTIONS: BillingAction[] = [
  {
    id: "monthly",
    label: "Upgrade monthly",
    detail: `${PRO_PRICES.monthly.amount} / month`,
    variant: "default",
    run: startCheckout.bind(null, "monthly"),
  },
  {
    id: "yearly",
    label: "Upgrade yearly",
    detail: `${PRO_PRICES.yearly.amount} / year, save ${YEARLY_DISCOUNT_PERCENT}%`,
    variant: "outline",
    run: startCheckout.bind(null, "yearly"),
  },
];

const MANAGE_ACTIONS: BillingAction[] = [
  { id: "portal", label: "Manage billing", variant: "outline", run: openBillingPortal },
];

const CHECKOUT_NOTICES = {
  success: "Payment received. Pro turns on within a few seconds; reload if it hasn't.",
  canceled: CHECKOUT_CANCELED_MESSAGE,
} as const;

const PERIOD_LABELS: Record<BillingPeriod, string> = { monthly: "Pro, monthly", yearly: "Pro, yearly" };

interface BillingCardProps {
  user: BillingUser;
  items: number;
  collections: number;
  // The page's searchParams, awaited here inside the settings <Suspense>
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// The user's plan, usage and billing buttons. Reads only columns the Stripe webhook writes, so it
// shows what Stripe last reported; Checkout's return can arrive a moment before the webhook.
export async function BillingCard({ user, items, collections, searchParams }: BillingCardProps) {
  const notice = checkoutNotice((await searchParams).checkout);
  const state = billingCardState(user);

  return (
    <Card id="billing" className="scroll-mt-6">
      <ScrollToHash id="billing" />
      <CardHeader>
        <CardTitle>
          <h2>Billing</h2>
        </CardTitle>
        <CardDescription>{planLabel(state)}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {notice === "success" && <FormAlert message={CHECKOUT_NOTICES.success} tone="success" />}
        {notice === "canceled" && (
          <p role="status" className="rounded-lg border px-3 py-2 text-sm text-muted-foreground">
            {CHECKOUT_NOTICES.canceled}
          </p>
        )}
        <PlanDetails state={state} items={items} collections={collections} />
        <BillingActions actions={state.kind === "free" ? UPGRADE_ACTIONS : MANAGE_ACTIONS} />
      </CardContent>
    </Card>
  );
}

function planLabel(state: BillingCardState): string {
  switch (state.kind) {
    case "free":
      return "Free plan";
    case "canceling":
      return `Pro until ${mediumDateFormat.format(state.endsOn)}`;
    default:
      return state.period ? PERIOD_LABELS[state.period] : "Pro";
  }
}

interface PlanDetailsProps {
  state: BillingCardState;
  items: number;
  collections: number;
}

function PlanDetails({ state, items, collections }: PlanDetailsProps) {
  switch (state.kind) {
    case "free":
      return (
        <ul className="grid gap-1 text-sm tabular-nums">
          <li>
            {items} of {FREE_LIMITS.items} items
          </li>
          <li>
            {collections} of {FREE_LIMITS.collections} collections
          </li>
        </ul>
      );
    case "canceling":
      return <p className="text-sm text-muted-foreground">Your subscription won&apos;t renew.</p>;
    case "past-due":
      return <p className="text-sm text-destructive">Payment failed. Update your card in Manage billing.</p>;
    case "renewing":
      return state.renewsOn ? (
        <p className="text-sm text-muted-foreground">Renews on {mediumDateFormat.format(state.renewsOn)}</p>
      ) : null;
  }
}
