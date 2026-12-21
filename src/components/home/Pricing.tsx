import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { UPGRADE_HREF } from "@/lib/constants/billing";
import { FREE_PLAN_FEATURES, FREE_PRICE, PRO_PLAN_FEATURES, REGISTER_HREF } from "@/lib/constants/home";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { BillingPeriodProvider, BillingToggle, ProPrice } from "./BillingPeriod";
import { PlanCard, type PlanCardProps } from "./PlanCard";
import { PlanPrice } from "./PlanPrice";
import { HomeSection, SectionHeader } from "./HomeSection";
import { Reveal } from "./Reveal";

export function Pricing() {
  return (
    <HomeSection id="pricing" titleId="pricing-title">
      <BillingPeriodProvider>
        <SectionHeader eyebrow="Pricing" title="Free while it fits. Pro when it doesn't." titleId="pricing-title" isCentered>
          <BillingToggle />
        </SectionHeader>

        <div className="mx-auto grid max-w-[52rem] gap-5 md:grid-cols-2">
          <Plan
            name="Free"
            price={<PlanPrice price={FREE_PRICE} />}
            features={FREE_PLAN_FEATURES}
            action={<PlanLink href={REGISTER_HREF}>Start free</PlanLink>}
          />
          <Plan
            name="Pro"
            price={<ProPrice />}
            features={PRO_PLAN_FEATURES}
            action={
              // Most visitors are signed out, so the sign-up link shows until the session is known
              <Suspense fallback={<PlanLink href={REGISTER_HREF} isFeatured>Go Pro</PlanLink>}>
                <GoProLink />
              </Suspense>
            }
            isFeatured
          />
        </div>
      </BillingPeriodProvider>
    </HomeSection>
  );
}

// Signed-in visitors pick a period on the upgrade page, then Stripe Checkout; everyone else signs up first
async function GoProLink() {
  const session = await getSession();
  return (
    <PlanLink href={session?.user ? UPGRADE_HREF : REGISTER_HREF} isFeatured>
      Go Pro
    </PlanLink>
  );
}

interface PlanLinkProps {
  href: string;
  isFeatured?: boolean;
  children: ReactNode;
}

function PlanLink({ href, isFeatured = false, children }: PlanLinkProps) {
  return (
    <Link
      href={href}
      className={cn(buttonVariants({ variant: isFeatured ? "default" : "outline", size: "lg" }), "mt-auto w-full")}
    >
      {children}
    </Link>
  );
}

function Plan(props: PlanCardProps) {
  return (
    <Reveal className={cn(props.isFeatured && "delay-90")}>
      <PlanCard {...props} />
    </Reveal>
  );
}
