"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { ToggleFavoriteState } from "@/actions/favorites";

const SAVE_FAILED = "Couldn't update the favorite. Try again.";

// The value clicked, until the saved value arrives from the server. Tied to the value it
// replaced, so it drops out on its own once the refreshed prop (or the drawer's item) changes.
interface PendingValue {
  base: boolean;
  value: boolean;
}

// A star that changes at once. The save sends the value wanted, never "flip". A failure puts
// the star back and toasts the error; success says nothing (the star is the confirmation) and
// refreshes the page so lists, stats and the sidebar pick up the change.
export function useFavoriteToggle(
  isFavorite: boolean,
  save: (next: boolean) => Promise<ToggleFavoriteState>,
  onSaved?: (next: boolean) => void,
) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingValue | null>(null);
  // Only the latest click's answer may touch the star: an older failure can't undo a newer click
  const requestRef = useRef(0);

  const shown = pending && pending.base === isFavorite ? pending.value : isFavorite;

  async function toggle() {
    const next = !shown;
    const request = ++requestRef.current;
    setPending({ base: isFavorite, value: next });

    let result: ToggleFavoriteState;
    try {
      result = await save(next);
    } catch {
      // The request never reached the action (offline, a deploy in between)
      result = { success: false, data: null, error: SAVE_FAILED, notFound: false };
    }

    if (request !== requestRef.current) return;
    if (!result.success) {
      setPending(null);
      toast.error(result.error ?? SAVE_FAILED);
      // Shows the saved value: an earlier click may have saved before this one failed, and an
      // item deleted elsewhere drops out of the list
      router.refresh();
      return;
    }
    onSaved?.(next);
    router.refresh();
  }

  return { isFavorite: shown, toggle };
}
