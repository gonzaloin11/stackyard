"use client";

import { Crown } from "lucide-react";
import { useRouter } from "next/navigation";
import { showUpgradeToast } from "@/components/billing/upgrade-toast";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const PRO_ONLY_MESSAGE = "AI features require Pro subscription";

// An editor header's AI button on the Free plan: a crown that offers an upgrade instead of calling
// the server. actionLabel names the action for screen readers ("Explain code").
export function ProOnlyAiButton({ actionLabel }: { actionLabel: string }) {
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
            aria-label={`${actionLabel}. ${PRO_ONLY_MESSAGE}`}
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
