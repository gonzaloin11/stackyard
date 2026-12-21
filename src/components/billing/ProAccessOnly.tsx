"use client";

import type { ReactNode } from "react";
import { WhenProAccess } from "@/components/billing/PlanGate";

// Shows a Pro feature's control only to users with Pro access, and nothing to anyone else. A hint
// only: the server refuses the feature anyway. Hidden until the plan is known, and when it couldn't
// be loaded.
export function ProAccessOnly({ children }: { children: ReactNode }) {
  return <WhenProAccess>{children}</WhenProAccess>;
}
