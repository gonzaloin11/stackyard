"use client";

import { Loader2, Sparkles } from "lucide-react";
import type { ComponentProps } from "react";
import { AI_ACTION_CLASS } from "@/components/items/ai-action";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AiActionButtonProps = Omit<ComponentProps<typeof Button>, "type" | "variant"> & {
  isPending: boolean;
};

// The ghost violet button behind every AI action (Suggest tags, Generate, Optimize, Explain): a
// spinner while it waits, else Sparkles. While pending it stays focusable, so keyboard focus doesn't
// drop to the page, and says it is busy; a button disabled for missing content leaves the tab order.
export function AiActionButton({
  isPending,
  disabled,
  focusableWhenDisabled = isPending,
  size = "xs",
  className,
  children,
  ...props
}: AiActionButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      disabled={disabled || isPending}
      focusableWhenDisabled={focusableWhenDisabled}
      aria-busy={isPending}
      className={cn(AI_ACTION_CLASS, className)}
      {...props}
    >
      {isPending ? <Loader2 aria-hidden className="animate-spin" /> : <Sparkles aria-hidden />}
      {children}
    </Button>
  );
}
