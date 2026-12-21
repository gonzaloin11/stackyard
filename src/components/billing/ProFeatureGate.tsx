"use client";

import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { usePlanUsage } from "@/components/billing/PlanProvider";
import { UPGRADE_HREF } from "@/lib/constants/billing";

interface ProFeatureGateProps {
  // What a user without Pro access is told instead of seeing the feature
  message: string;
  children: ReactNode;
}

// Shows a Pro feature, or an upgrade note to users without Pro access. A hint only: the server
// refuses the feature anyway. Nothing shows until the plan is known (it almost always is by the time
// a dialog opens): rendering the feature as the fallback would mount it twice, and a remounted
// FileUpload discards the upload its form still holds.
export function ProFeatureGate({ message, children }: ProFeatureGateProps) {
  return (
    <Suspense fallback={null}>
      <Gate message={message}>{children}</Gate>
    </Suspense>
  );
}

function Gate({ message, children }: ProFeatureGateProps) {
  const usage = usePlanUsage();
  if (!usage || usage.hasProAccess) return children;

  return (
    <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
      {message}{" "}
      <Link href={UPGRADE_HREF} className="font-medium text-foreground underline underline-offset-4">
        Upgrade to Pro
      </Link>
    </p>
  );
}
