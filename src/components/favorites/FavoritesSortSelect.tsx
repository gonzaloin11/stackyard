"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  FAVORITES_SORT_LABELS,
  FAVORITES_SORTS,
  favoritesSortHref,
  parseFavoritesSort,
  type FavoritesSort,
} from "@/lib/favorites-sort";

const OPTIONS = FAVORITES_SORTS.map((value) => ({ value, label: FAVORITES_SORT_LABELS[value] }));

const LABEL_ID = "favorites-sort-label";
const VALUE_ID = "favorites-sort-value";

// The sort lives in ?sort, so a reload or a shared link keeps it. Reads the URL, so it renders
// inside its own <Suspense>. The list keeps showing while the new order loads.
export function FavoritesSortSelect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const sort = parseFavoritesSort(searchParams.get("sort") ?? undefined);

  function handleChange(next: FavoritesSort | null) {
    if (next === null || next === sort) return;
    startTransition(() => router.replace(favoritesSortHref(next), { scroll: false }));
  }

  return (
    <div className="flex items-center gap-2">
      <span id={LABEL_ID} className="text-sm text-muted-foreground">
        Sort
      </span>
      <Select value={sort} items={OPTIONS} onValueChange={handleChange}>
        {/* The label and the chosen value, so screen readers hear both */}
        <SelectTrigger aria-labelledby={`${LABEL_ID} ${VALUE_ID}`} aria-busy={isPending} className="w-32">
          <SelectValue id={VALUE_ID} />
        </SelectTrigger>
        <SelectContent aria-labelledby={LABEL_ID}>
          {OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
