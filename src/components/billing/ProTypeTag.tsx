"use client";

import { Suspense } from "react";
import { usePlanUsage } from "@/components/billing/PlanProvider";
import { Badge } from "@/components/ui/badge";

// A PRO tag for a Pro-only item type, shown only to users without Pro access. Inside the type's
// radio label, so screen readers hear "File (Pro plan)" rather than "File PRO".
export function ProTypeTag() {
  return (
    <Suspense fallback={null}>
      <Tag />
    </Suspense>
  );
}

function Tag() {
  const usage = usePlanUsage();
  if (!usage || usage.hasProAccess) return null;

  return (
    <>
      <Badge
        aria-hidden
        variant="outline"
        className="h-4 px-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground"
      >
        PRO
      </Badge>
      <span className="sr-only"> (Pro plan)</span>
    </>
  );
}
