import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import type { SearchItem } from "@/types/items";

const REQUEST_TIMEOUT_MS = 10_000;
const LOAD_FAILED = "Couldn't load your stash. Try again.";

const STATUS_ERRORS: Record<number, string> = {
  401: SIGNED_OUT_MESSAGE,
};

export type SearchItemsState = { status: "loaded"; items: SearchItem[] } | { status: "error"; message: string };

// Dates arrive as ISO strings in JSON
type SearchItemJson = Omit<SearchItem, "lastUsedAt" | "updatedAt"> & {
  lastUsedAt: string | null;
  updatedAt: string;
};

interface SearchItemsResponse {
  success: boolean;
  data: SearchItemJson[] | null;
  error: string | null;
}

function toSearchItem({ lastUsedAt, updatedAt, ...item }: SearchItemJson): SearchItem {
  return { ...item, lastUsedAt: lastUsedAt ? new Date(lastUsedAt) : null, updatedAt: new Date(updatedAt) };
}

// Loads the command palette's items from GET /api/search-items when it opens. Never throws: every
// failure becomes an error state with a message for the palette. Returns null once `signal`
// aborts (the palette closed), so a stale answer is dropped.
export async function fetchSearchItems(signal: AbortSignal): Promise<SearchItemsState | null> {
  try {
    const response = await fetch("/api/search-items", {
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    if (!response.ok) return { status: "error", message: STATUS_ERRORS[response.status] ?? LOAD_FAILED };

    const body = (await response.json()) as SearchItemsResponse;
    if (!body.success || !body.data) return { status: "error", message: LOAD_FAILED };
    return { status: "loaded", items: body.data.map(toSearchItem) };
  } catch {
    if (signal.aborted) return null;
    return { status: "error", message: LOAD_FAILED };
  }
}
