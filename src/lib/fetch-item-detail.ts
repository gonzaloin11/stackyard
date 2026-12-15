import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import type { ItemDetail } from "@/types/items";

const REQUEST_TIMEOUT_MS = 10_000;
const LOAD_FAILED = "Couldn't load this item. Try again.";

const STATUS_ERRORS: Record<number, string> = {
  401: SIGNED_OUT_MESSAGE,
  404: "This item no longer exists.",
};

export type ItemDetailState =
  | { status: "loading" }
  | { status: "loaded"; item: ItemDetail }
  | { status: "error"; message: string };

// Dates arrive as ISO strings in JSON
type ItemDetailJson = Omit<ItemDetail, "lastUsedAt" | "createdAt" | "updatedAt"> & {
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

interface ItemDetailResponse {
  success: boolean;
  data: ItemDetailJson | null;
  error: string | null;
}

function toItemDetail({ lastUsedAt, createdAt, updatedAt, ...item }: ItemDetailJson): ItemDetail {
  return {
    ...item,
    lastUsedAt: lastUsedAt ? new Date(lastUsedAt) : null,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  };
}

// Loads the item drawer's data from GET /api/items/[id]. Never throws: every failure becomes an
// error state with a message for the drawer. Returns null once `signal` aborts (the drawer
// closed or opened another item), so a stale answer is dropped.
export async function fetchItemDetail(id: string, signal: AbortSignal): Promise<ItemDetailState | null> {
  try {
    const response = await fetch(`/api/items/${encodeURIComponent(id)}`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
    });
    if (!response.ok) return { status: "error", message: STATUS_ERRORS[response.status] ?? LOAD_FAILED };

    const body = (await response.json()) as ItemDetailResponse;
    if (!body.success || !body.data) return { status: "error", message: LOAD_FAILED };
    return { status: "loaded", item: toItemDetail(body.data) };
  } catch {
    if (signal.aborted) return null;
    return { status: "error", message: LOAD_FAILED };
  }
}
