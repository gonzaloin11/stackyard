"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { showUpgradeToast } from "@/components/billing/upgrade-toast";
import { classifyActionResult, type ActionResultFlags } from "@/lib/action-outcome";
import type { FieldErrors } from "@/lib/validations/field-errors";

interface ActionResult extends ActionResultFlags {
  error: string | null;
  fieldErrors?: FieldErrors | null;
}

interface RunHandlers<R> {
  // Shown when the call throws (network or server) or a failure carries no message
  failedMessage: string;
  onSuccess: (result: R) => void;
  // Every failure that isn't handled as not found; {} clears the last attempt's errors
  onFieldErrors?: (fieldErrors: FieldErrors) => void;
  // A row already gone (deleted in another tab). Without it, not found is an ordinary error.
  onNotFound?: (result: R) => void;
}

type RunAction = <R extends ActionResult>(call: () => Promise<R>, handlers: RunHandlers<R>) => void;

// Runs a server action from a form or button: pending state, the thrown-request toast, field
// errors, and the Upgrade toast for a plan refusal. Each caller keeps its own success steps.
export function useServerAction(): [isPending: boolean, run: RunAction] {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function run<R extends ActionResult>(call: () => Promise<R>, handlers: RunHandlers<R>) {
    startTransition(async () => {
      let result: R;
      try {
        result = await call();
      } catch {
        // The action itself never throws; this is the network or server failing
        toast.error(handlers.failedMessage);
        return;
      }

      const outcome = classifyActionResult(result);
      if (outcome === "success") {
        handlers.onSuccess(result);
        return;
      }
      if (outcome === "notFound" && handlers.onNotFound) {
        handlers.onNotFound(result);
        return;
      }

      handlers.onFieldErrors?.(result.fieldErrors ?? {});
      const message = result.error ?? handlers.failedMessage;
      if (outcome === "upgrade") showUpgradeToast(message, (href) => router.push(href));
      else toast.error(message);
    });
  }

  return [isPending, run];
}
