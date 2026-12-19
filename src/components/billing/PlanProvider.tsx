"use client";

import { createContext, use, useContext, type ReactNode } from "react";
import type { PlanUsage } from "@/types/billing";

// The signed-in user's plan and usage, or null when signed out or the query failed
export type PlanUsagePromise = Promise<PlanUsage | null>;

const PlanUsageContext = createContext<PlanUsagePromise | null>(null);

// The plan, for hints only: suspends until AppShell's query answers, so read it inside <Suspense>.
// null outside a provider (and when signed out or the query failed), which shows no hint.
export function usePlanUsage(): PlanUsage | null {
  const promise = useContext(PlanUsageContext);
  return promise ? use(promise) : null;
}

interface PlanProviderProps {
  // Started by AppShell without awaiting, so nothing waits on the counts until a dialog reads them
  usage: PlanUsagePromise;
  children: ReactNode;
}

// Shares one streamed plan query with the create dialogs. AppShell starts a fresh promise on every
// render, so router.refresh() after a create brings the new counts.
export function PlanProvider({ usage, children }: PlanProviderProps) {
  return <PlanUsageContext value={usage}>{children}</PlanUsageContext>;
}
