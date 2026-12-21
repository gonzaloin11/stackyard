import { redirect } from "next/navigation";
import { BillingPeriodProvider, BillingToggle, ProPrice } from "@/components/home/BillingPeriod";
import { PlanCard } from "@/components/home/PlanCard";
import { PlanPrice } from "@/components/home/PlanPrice";
import { buttonVariants } from "@/components/ui/button";
import { UpgradeCheckoutForm } from "@/components/upgrade/UpgradeCheckoutForm";
import { CHECKOUT_CANCELED_MESSAGE, checkoutNotice } from "@/lib/billing-display";
import { BILLING_HREF } from "@/lib/constants/billing";
import { FREE_PLAN_FEATURES, FREE_PRICE, PRO_PLAN_FEATURES } from "@/lib/constants/home";
import { getBillingUser } from "@/lib/db/users";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const SIGN_IN_TO_UPGRADE = "/sign-in?callbackUrl=%2Fupgrade";

interface UpgradeContentProps {
  // The page's searchParams, for the notice a canceled checkout returns with
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Free and Pro side by side with a Monthly / Yearly toggle; the Pro card's button starts Stripe
// Checkout. Reads the session cookie, so it renders at request time inside the page's <Suspense>.
export async function UpgradeContent({ searchParams }: UpgradeContentProps) {
  const session = await getSession();
  const userId = session?.user?.id;
  // The proxy already redirects signed-out requests; this covers a session without an id
  if (!userId) redirect(SIGN_IN_TO_UPGRADE);

  const [user, params] = await Promise.all([getBillingUser(userId), searchParams]);
  // The session outlived the account (deleted elsewhere)
  if (!user) redirect(SIGN_IN_TO_UPGRADE);
  // Subscribers change or cancel their plan from the Billing card (Stripe's portal)
  if (user.isPro) redirect(BILLING_HREF);

  return (
    <BillingPeriodProvider>
      <div className="flex justify-center">
        <BillingToggle />
      </div>

      {checkoutNotice(params.checkout) === "canceled" && (
        <p role="status" className="mx-auto rounded-lg border px-3 py-2 text-sm text-muted-foreground">
          {CHECKOUT_CANCELED_MESSAGE}
        </p>
      )}

      <div className="mx-auto mt-4 grid w-full max-w-[52rem] gap-5 md:grid-cols-2">
        <PlanCard
          name="Free"
          price={<PlanPrice price={FREE_PRICE} />}
          features={FREE_PLAN_FEATURES}
          action={
            <p
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "pointer-events-none mt-auto w-full text-muted-foreground"
              )}
            >
              Your current plan
            </p>
          }
          titleAs="h2"
        />
        <PlanCard
          name="Pro"
          price={<ProPrice />}
          features={PRO_PLAN_FEATURES}
          action={
            // The seed makes the demo account Pro, but an older database can hold it as Free
            user.isDemo ? (
              <p className="mt-auto text-center text-sm text-muted-foreground">
                The shared demo account can&apos;t subscribe. Register your own account to upgrade.
              </p>
            ) : (
              <UpgradeCheckoutForm />
            )
          }
          isFeatured
          titleAs="h2"
        />
      </div>
    </BillingPeriodProvider>
  );
}
