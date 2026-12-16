"use client";

import type { ToggleFavoriteState } from "@/actions/favorites";
import { useOptimisticToggle } from "@/hooks/use-optimistic-toggle";

const SAVE_FAILED = "Couldn't update the favorite. Try again.";

// A star that changes at once. Success says nothing (the star is the confirmation); a failure
// puts the star back and toasts the error.
export function useFavoriteToggle(
  isFavorite: boolean,
  save: (next: boolean) => Promise<ToggleFavoriteState>,
  onSaved?: (next: boolean) => void,
) {
  const { value, toggle } = useOptimisticToggle(isFavorite, save, { failedMessage: SAVE_FAILED, onSaved });
  return { isFavorite: value, toggle };
}
