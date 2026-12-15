import { CollectionGrid } from "@/components/collections/CollectionGrid";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { getCollections } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/users";

// /collections: every collection of the signed-in user
export async function CollectionsList() {
  const userId = await getCurrentUserId();
  const collections = await getCollections(userId);

  if (collections.length === 0) {
    return <EmptyState message="No collections yet. Create one with New collection in the top bar." />;
  }

  return <CollectionGrid collections={collections} />;
}
