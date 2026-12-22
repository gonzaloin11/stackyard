"use client";

import { WhenFreePlan, WhenProAccess } from "@/components/billing/PlanGate";
import { AiActionButton } from "@/components/items/AiActionButton";
import { ProOnlyAiButton } from "@/components/items/ProOnlyAiButton";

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
        <AiActionButton
          isPending={isPending}
          size={hasExplanation ? "icon-xs" : "xs"}
          onClick={onExplain}
          disabled={disabled}
          aria-label={isPending ? "Explaining the code" : idleLabel}
          title={hasExplanation ? idleLabel : undefined}
          className="my-0"
        >
          {!hasExplanation && (isPending ? "Explaining" : "Explain")}
        </AiActionButton>
      </WhenProAccess>
      <WhenFreePlan>{() => <ProOnlyAiButton actionLabel="Explain code" />}</WhenFreePlan>
    </>
  );
}
