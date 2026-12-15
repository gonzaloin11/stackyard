import { CollectionCard } from "@/components/dashboard/CollectionCard";
import type { CollectionSummary } from "@/lib/db/collections";

export const COLLECTION_GRID_CLASS = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

interface CollectionGridProps {
  collections: CollectionSummary[];
}

// Collection cards on the dashboard and on /collections; each card links to its collection page
export function CollectionGrid({ collections }: CollectionGridProps) {
  return (
    <div className={COLLECTION_GRID_CLASS}>
      {collections.map((collection) => (
        <CollectionCard key={collection.id} collection={collection} />
      ))}
    </div>
  );
}
