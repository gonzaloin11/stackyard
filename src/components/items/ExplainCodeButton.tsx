"use client";

import { Crown, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { WhenFreePlan, WhenProAccess } from "@/components/billing/PlanGate";
import { showUpgradeToast } from "@/components/billing/upgrade-toast";
import { AI_ACTION_CLASS } from "@/components/items/ai-action";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const PRO_ONLY_MESSAGE = "AI features require Pro subscription";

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
      <WhenFreePlan>{() => <ProOnlyExplainButton />}</WhenFreePlan>
    </>
  );
}

function ProOnlyExplainButton() {
  const router = useRouter();

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => showUpgradeToast(`${PRO_ONLY_MESSAGE}.`, (href) => router.push(href))}
            aria-label={`Explain code. ${PRO_ONLY_MESSAGE}`}
            className="text-amber-400 hover:text-amber-300"
          />
        }
      >
        <Crown aria-hidden />
      </TooltipTrigger>
      <TooltipContent>{PRO_ONLY_MESSAGE}</TooltipContent>
    </Tooltip>
  );
}
