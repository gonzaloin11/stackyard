"use client";

import { createContext, use, useState, type ReactNode } from "react";
import { STRONG_BORDER_CLASS, SURFACE_CLASS } from "@/components/home/home-classes";
import { PRO_PRICES, YEARLY_DISCOUNT_PERCENT, type BillingPeriod } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { PlanPrice } from "./PlanPrice";

// The Monthly / Yearly choice on the pricing section and /upgrade, shared by the toggle, the Pro
// price and (on /upgrade) the checkout button. Everything else stays a server component.

const BillingPeriodContext = createContext<{
  period: BillingPeriod;
  setPeriod: (period: BillingPeriod) => void;
} | null>(null);

export function useBillingPeriod() {
  const context = use(BillingPeriodContext);
  if (!context) throw new Error("useBillingPeriod must be used inside BillingPeriodProvider");
  return context;
}

interface BillingPeriodProviderProps {
  children: ReactNode;
}

export function BillingPeriodProvider({ children }: BillingPeriodProviderProps) {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  return <BillingPeriodContext value={{ period, setPeriod }}>{children}</BillingPeriodContext>;
}

const PERIOD_OPTIONS: readonly { period: BillingPeriod; label: string }[] = [
  { period: "monthly", label: "Monthly" },
  { period: "yearly", label: "Yearly" },
];

export function BillingToggle() {
  const { period, setPeriod } = useBillingPeriod();

  return (
    <div role="group" aria-label="Billing period" className={cn("mt-7 inline-flex gap-0.5 rounded-full border p-[3px]", STRONG_BORDER_CLASS, SURFACE_CLASS)}>
      {PERIOD_OPTIONS.map((option) => {
        const isSelected = option.period === period;
        return (
          <button
            key={option.period}
            type="button"
            aria-pressed={isSelected}
            onClick={() => setPeriod(option.period)}
            className={cn(
              "inline-flex h-8.5 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              isSelected ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
            {option.period === "yearly" && (
              <span className={cn("font-mono text-[0.68rem]", isSelected ? "text-blue-700" : "text-snippet")}>
                Save {YEARLY_DISCOUNT_PERCENT}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// The Pro plan's price and billing note for the chosen period, announced when it changes
export function ProPrice() {
  const { period } = useBillingPeriod();

  return (
    <div aria-live="polite">
      <PlanPrice price={PRO_PRICES[period]} />
    </div>
  );
}
