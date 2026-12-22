"use client";

import { WhenFreePlan } from "@/components/billing/PlanGate";
import { PRO_BADGE_CLASS } from "@/components/billing/pro-badge";
import { Badge } from "@/components/ui/badge";

// A PRO tag for a Pro-only item type, shown only to users without Pro access. Inside the type's
// radio label, so screen readers hear "File (Pro plan)" rather than "File PRO".
export function ProTypeTag() {
  return (
    <WhenFreePlan>
      {() => (
        <>
          <Badge aria-hidden variant="outline" className={PRO_BADGE_CLASS}>
            PRO
          </Badge>
          <span className="sr-only"> (Pro plan)</span>
        </>
      )}
    </WhenFreePlan>
  );
}
