import { CollectionGrid } from "@/components/collections/CollectionGrid";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { getRecentCollections } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/users";

export async function RecentCollections() {
  const userId = await getCurrentUserId();
  const collections = await getRecentCollections(userId);

  if (collections.length === 0) {
    return <EmptyState message="No collections yet." />;
  }

  return <CollectionGrid collections={collections} />;
}
