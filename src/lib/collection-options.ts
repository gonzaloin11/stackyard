import { getCollectionOptions } from "@/lib/db/collections";
import { loadForSession } from "@/lib/session-loader";
import type { CollectionOption } from "@/types/collections";

// The item forms' collections, which AppShell sends to the client as a promise. It never
// redirects or rejects: a redirect or error inside a promise read with use() would reach the forms
// as a crash. Signed-out requests get an empty list here and are redirected by RequireSession and
// the sidebar; a failed query gives null, which the picker shows as an error.
export async function loadCollectionOptions(): Promise<CollectionOption[] | null> {
  return loadForSession("Loading the collection options", { signedOut: [], failed: null }, (user) =>
    getCollectionOptions(user.id),
  );
}
