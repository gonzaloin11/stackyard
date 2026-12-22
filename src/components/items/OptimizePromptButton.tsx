"use client";

import type { Ref } from "react";
import { WhenFreePlan, WhenProAccess } from "@/components/billing/PlanGate";
import { AiActionButton } from "@/components/items/AiActionButton";
import { ProOnlyAiButton } from "@/components/items/ProOnlyAiButton";

interface OptimizePromptButtonProps {
  isPending: boolean;
  disabled?: boolean;
  onOptimize: () => void;
  // Focus comes back here when the user keeps the original
  buttonRef?: Ref<HTMLButtonElement>;
}

// The prompt editor's Optimize button: a working button with Pro access, a crown that offers an
// upgrade on the Free plan, and nothing while the plan loads. A hint only: the server refuses Free users.
export function OptimizePromptButton({
  isPending,
  disabled = false,
  onOptimize,
  buttonRef,
}: OptimizePromptButtonProps) {
  return (
    <>
      <WhenProAccess>
        <AiActionButton
          ref={buttonRef}
          isPending={isPending}
          onClick={onOptimize}
          disabled={disabled}
          // Stays focusable while an accept is saving too, so focus doesn't drop to the page
          focusableWhenDisabled
          aria-label={isPending ? "Optimizing the prompt" : "Optimize prompt with AI"}
          className="my-0"
        >
          {isPending ? "Optimizing" : "Optimize"}
        </AiActionButton>
      </WhenProAccess>
      <WhenFreePlan>{() => <ProOnlyAiButton actionLabel="Optimize prompt" />}</WhenFreePlan>
    </>
  );
}
