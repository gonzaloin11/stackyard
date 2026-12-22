"use client";

import { Loader2, Sparkles } from "lucide-react";
import type { Ref } from "react";
import { WhenFreePlan, WhenProAccess } from "@/components/billing/PlanGate";
import { AI_ACTION_CLASS } from "@/components/items/ai-action";
import { ProOnlyAiButton } from "@/components/items/ProOnlyAiButton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
        <Button
          ref={buttonRef}
          type="button"
          variant="ghost"
          size="xs"
          onClick={onOptimize}
          disabled={disabled || isPending}
          // Keeps keyboard focus on the button while it waits, instead of dropping it to the page
          focusableWhenDisabled
          aria-label={isPending ? "Optimizing the prompt" : "Optimize prompt with AI"}
          className={cn(AI_ACTION_CLASS, "my-0")}
        >
          {isPending ? <Loader2 aria-hidden className="animate-spin" /> : <Sparkles aria-hidden />}
          {isPending ? "Optimizing" : "Optimize"}
        </Button>
      </WhenProAccess>
      <WhenFreePlan>{() => <ProOnlyAiButton actionLabel="Optimize prompt" />}</WhenFreePlan>
    </>
  );
}
