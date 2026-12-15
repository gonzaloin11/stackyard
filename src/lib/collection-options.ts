import { unstable_rethrow } from "next/navigation";
import { getCollectionOptions } from "@/lib/db/collections";
import { getSession } from "@/lib/session";
import type { CollectionOption } from "@/types/collections";

// The item forms' collections, which AppShell sends to the client as a promise. It never
// redirects or rejects: a redirect or error inside a promise read with use() would reach the forms
// as a crash. Signed-out requests get an empty list here and are redirected by RequireSession and
// the sidebar; a failed query gives null, which the picker shows as an error.
export async function loadCollectionOptions(): Promise<CollectionOption[] | null> {
  try {
    const session = await getSession();
    const userId = session?.user?.id;
    return userId ? await getCollectionOptions(userId) : [];
  } catch (error) {
    // Next's own control-flow errors (a prerender bail-out) must not be swallowed here
    unstable_rethrow(error);
    console.error("Loading the collection options failed", error);
    return null;
  }
}
