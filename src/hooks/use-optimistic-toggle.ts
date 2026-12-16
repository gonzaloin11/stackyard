"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";

// What a toggle's server action answers; the favorite and pin states both fit it
export interface ToggleSaveResult {
  success: boolean;
  error: string | null;
}

interface OptimisticToggleOptions {
  // Toasted when the request never reached the action, or the action gave no message
  failedMessage: string;
  // Toasted after a successful save; nothing is shown when it's left out
  successMessage?: (next: boolean) => string;
  onSaved?: (next: boolean) => void;
}

// The value clicked, until the saved value arrives from the server. Tied to the value it
// replaced, so it drops out on its own once the refreshed prop (or the drawer's item) changes.
interface PendingValue {
  base: boolean;
  value: boolean;
}

// A boolean control that changes at once. The save sends the value wanted, never "flip". A
// failure puts the control back and toasts the error; success refreshes the page so lists, stats
// and the sidebar pick up the change.
export function useOptimisticToggle(
  value: boolean,
  save: (next: boolean) => Promise<ToggleSaveResult>,
  { failedMessage, successMessage, onSaved }: OptimisticToggleOptions,
) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingValue | null>(null);
  // Only the latest click's answer may touch the control: an older failure can't undo a newer click
  const requestRef = useRef(0);
  // The newest value the server saved during this run of quick clicks, including from a click a
  // later one superseded, so a failure falls back to what is really stored instead of the prop
  const confirmedRef = useRef<boolean | null>(null);

  const isPending = pending !== null && pending.base === value;
  const shown = isPending ? pending.value : value;

  async function toggle() {
    const next = !shown;
    const request = ++requestRef.current;
    // A click after the last one settled starts a new run: earlier answers don't apply to it
    if (!isPending) confirmedRef.current = null;
    setPending({ base: value, value: next });

    let result: ToggleSaveResult;
    try {
      result = await save(next);
    } catch {
      // The request never reached the action (offline, a deploy in between)
      result = { success: false, error: failedMessage };
    }

    // Server actions run one at a time, so the last success is what the database holds
    if (result.success) confirmedRef.current = next;
    if (request !== requestRef.current) return;
    if (!result.success) {
      const confirmed = confirmedRef.current;
      toast.error(result.error ?? failedMessage);
      if (confirmed === null) {
        setPending(null);
      } else {
        // An earlier click saved before this one failed: show and report that value, since the
        // drawer only learns a saved value through onSaved
        setPending({ base: value, value: confirmed });
        onSaved?.(confirmed);
      }
      // Lists show the saved value, and an item deleted elsewhere drops out
      router.refresh();
      return;
    }
    if (successMessage) toast.success(successMessage(next));
    onSaved?.(next);
    router.refresh();
  }

  return { value: shown, toggle };
}
