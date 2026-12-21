"use client";

import { Suspense, type ReactNode } from "react";
import { usePlanUsage } from "@/components/billing/PlanProvider";
import type { FreePlanUsage } from "@/types/billing";

interface WhenFreePlanProps {
  // Rendered only once the plan is known to be Free
  children: (usage: FreePlanUsage) => ReactNode;
  // Rendered for Pro access (and everyone while gating is off) and when the plan couldn't be loaded
  otherwise?: ReactNode;
}

// Plan hints read AppShell's streamed plan. Both gates render nothing while it loads: a fallback
// that showed either branch would mount it twice.
export function WhenFreePlan({ children, otherwise = null }: WhenFreePlanProps) {
  return (
    <Suspense fallback={null}>
      <FreePlanGate otherwise={otherwise}>{children}</FreePlanGate>
    </Suspense>
  );
}

function FreePlanGate({ children, otherwise }: Required<WhenFreePlanProps>) {
  const usage = usePlanUsage();
  if (!usage || usage.hasProAccess) return otherwise;
  return children(usage);
}

// Rendered only once the plan is known to have Pro access; nothing when it couldn't be loaded
export function WhenProAccess({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ProAccessGate>{children}</ProAccessGate>
    </Suspense>
  );
}

function ProAccessGate({ children }: { children: ReactNode }) {
  const usage = usePlanUsage();
  return usage?.hasProAccess ? children : null;
}
