"use client";

import { Suspense } from "react";
import { usePlanUsage } from "@/components/billing/PlanProvider";
import { FREE_LIMITS } from "@/lib/constants/limits";

type PlanLimit = keyof typeof FREE_LIMITS;

interface PlanUsageLineProps {
  limit: PlanLimit;
}

// "12 of 50 items" for users on the Free plan, nothing for Pro or while gating is off. Always
// shown (not only near the limit), so the limit is never a surprise.
export function PlanUsageLine({ limit }: PlanUsageLineProps) {
  return (
    <Suspense fallback={null}>
      <UsageLine limit={limit} />
    </Suspense>
  );
}

function UsageLine({ limit }: PlanUsageLineProps) {
  const usage = usePlanUsage();
  if (!usage || usage.hasProAccess) return null;

  return (
    <p className="text-xs text-muted-foreground tabular-nums">
      {usage[limit]} of {FREE_LIMITS[limit]} {limit} on the Free plan
    </p>
  );
}
