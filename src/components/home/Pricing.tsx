import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { BILLING_HREF } from "@/lib/constants/billing";
import { FREE_PLAN_FEATURES, FREE_PRICE, PRO_PLAN_FEATURES, REGISTER_HREF } from "@/lib/constants/home";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { BillingPeriodProvider, BillingToggle, ProPrice } from "./BillingPeriod";
import { PlanPrice } from "./PlanPrice";
import { BRAND_GRADIENT_CLASS, RAISED_SURFACE_CLASS, SURFACE_CLASS } from "./home-classes";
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

// Signed-in visitors upgrade from the Billing card (Stripe Checkout); everyone else signs up first
async function GoProLink() {
  const session = await getSession();
  return (
    <PlanLink href={session?.user ? BILLING_HREF : REGISTER_HREF} isFeatured>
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

interface PlanProps {
  name: string;
  price: ReactNode;
  features: readonly string[];
  action: ReactNode;
  isFeatured?: boolean;
}

function Plan({ name, price, features, action, isFeatured = false }: PlanProps) {
  return (
    <Reveal className={cn(isFeatured && "delay-90")}>
      <article
        className={cn(
          "relative flex h-full flex-col rounded-xl",
          isFeatured
            ? // A blue gradient border: the gradient shows through a 1 px gap around the surface
              cn("p-px shadow-[0_30px_80px_-40px] shadow-snippet/45", BRAND_GRADIENT_CLASS)
            : cn("border", SURFACE_CLASS)
        )}
      >
        <div
          className={cn(
            "flex flex-1 flex-col px-7 py-8",
            isFeatured && cn("rounded-[calc(var(--radius-xl)-1px)]", RAISED_SURFACE_CLASS)
          )}
        >
          {isFeatured && (
            <span className="absolute -top-3 right-6 rounded-full bg-foreground px-2.5 py-1 font-mono text-[0.7rem] leading-none text-background">
              Most popular
            </span>
          )}
          <h3 className="text-lg leading-none font-semibold">{name}</h3>
          {price}
          <ul className="mb-8 grid gap-2.5 border-t pt-5 text-[0.93rem]">
            {features.map((feature) => (
              <li
                key={feature}
                className={cn(
                  "flex items-baseline gap-2.5 before:font-mono before:content-['+']",
                  isFeatured ? "before:text-snippet" : "before:text-muted-foreground/70"
                )}
              >
                {feature}
              </li>
            ))}
          </ul>
          {action}
        </div>
      </article>
    </Reveal>
  );
}
