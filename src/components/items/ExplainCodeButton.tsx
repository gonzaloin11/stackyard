"use client";

import { Loader2, Sparkles } from "lucide-react";
import { WhenFreePlan, WhenProAccess } from "@/components/billing/PlanGate";
import { AI_ACTION_CLASS } from "@/components/items/ai-action";
import { ProOnlyAiButton } from "@/components/items/ProOnlyAiButton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExplainCodeButtonProps {
  isPending: boolean;
  // Once an explanation is shown, the button asks again and leaves the word to the Explain tab
  hasExplanation: boolean;
  disabled?: boolean;
  onExplain: () => void;
}

// The code editor's Explain button: a working button with Pro access, a crown that offers an upgrade
// on the Free plan, and nothing while the plan loads. A hint only: the server refuses Free users.
export function ExplainCodeButton({
  isPending,
  hasExplanation,
  disabled = false,
  onExplain,
}: ExplainCodeButtonProps) {
  const idleLabel = hasExplanation ? "Explain again" : "Explain code with AI";

  return (
    <>
      <WhenProAccess>
        <Button
          type="button"
          variant="ghost"
          size={hasExplanation ? "icon-xs" : "xs"}
          onClick={onExplain}
          disabled={disabled || isPending}
          aria-label={isPending ? "Explaining the code" : idleLabel}
          title={hasExplanation ? idleLabel : undefined}
          className={cn(AI_ACTION_CLASS, "my-0")}
        >
          {isPending ? <Loader2 aria-hidden className="animate-spin" /> : <Sparkles aria-hidden />}
          {!hasExplanation && (isPending ? "Explaining" : "Explain")}
        </Button>
      </WhenProAccess>
      <WhenFreePlan>{() => <ProOnlyAiButton actionLabel="Explain code" />}</WhenFreePlan>
    </>
  );
}
