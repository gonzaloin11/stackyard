"use client";

import { WhenFreePlan } from "@/components/billing/PlanGate";
import { FREE_LIMITS } from "@/lib/constants/limits";

type PlanLimit = keyof typeof FREE_LIMITS;

interface PlanUsageLineProps {
  limit: PlanLimit;
}

// "12 of 50 items" for users on the Free plan, nothing for Pro or while gating is off. Always
// shown (not only near the limit), so the limit is never a surprise.
export function PlanUsageLine({ limit }: PlanUsageLineProps) {
  return (
    <WhenFreePlan>
      {(usage) => (
        <p className="text-xs text-muted-foreground tabular-nums">
          {usage[limit]} of {FREE_LIMITS[limit]} {limit} on the Free plan
        </p>
      )}
    </WhenFreePlan>
  );
}
