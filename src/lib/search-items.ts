import { unstable_rethrow } from "next/navigation";
import { getSearchItems } from "@/lib/db/items";
import { getSession } from "@/lib/session";
import type { SearchItem } from "@/types/items";

// The command palette's items, which AppShell sends to the client as a promise. Like
// loadCollectionOptions, it never redirects or rejects: signed-out requests get an empty list
// (RequireSession and the sidebar redirect them) and a failed query gives null, which the
// palette shows as an error.
export async function loadSearchItems(): Promise<SearchItem[] | null> {
  try {
    const session = await getSession();
    const userId = session?.user?.id;
    return userId ? await getSearchItems(userId) : [];
  } catch (error) {
    // Next's own control-flow errors (a prerender bail-out) must not be swallowed here
    unstable_rethrow(error);
    console.error("Loading the search items failed", error);
    return null;
  }
}
