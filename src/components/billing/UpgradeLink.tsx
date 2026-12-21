"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { usePlanUsage } from "@/components/billing/PlanProvider";
import { buttonVariants } from "@/components/ui/button";
import { UPGRADE_HREF } from "@/lib/constants/billing";
import { cn } from "@/lib/utils";

// The top bar's Upgrade link for users without Pro access: a ghost button, quieter than New.
// Icon-only below sm, where the bar is tight. Nothing shows until the plan is known, and nothing
// for Pro users or while feature gating is off.
export function UpgradeLink() {
  return (
    <Suspense fallback={null}>
      <UpgradeLinkForPlan />
    </Suspense>
  );
}

function UpgradeLinkForPlan() {
  const usage = usePlanUsage();
  const pathname = usePathname();
  if (!usage || usage.hasProAccess) return null;

  return (
    <Link
      href={UPGRADE_HREF}
      aria-current={pathname === UPGRADE_HREF ? "page" : undefined}
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "size-10 shrink-0 text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground sm:h-8 sm:w-auto"
      )}
    >
      <Sparkles aria-hidden data-icon="inline-start" />
      <span className="sr-only sm:not-sr-only">Upgrade</span>
    </Link>
  );
}
