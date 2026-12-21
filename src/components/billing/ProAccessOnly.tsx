"use client";

import { Suspense, type ReactNode } from "react";
import { usePlanUsage } from "@/components/billing/PlanProvider";

// Shows a Pro feature's control only to users with Pro access, and nothing to anyone else. A hint
// only: the server refuses the feature anyway. Hidden until the plan is known, and when it couldn't
// be loaded.
export function ProAccessOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const usage = usePlanUsage();
  return usage?.hasProAccess ? children : null;
}
