import { notFound } from "next/navigation";
import { CollectionHeaderActions } from "@/components/collections/CollectionHeaderActions";
import { CollectionTypeSection } from "@/components/collections/CollectionTypeSection";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { groupItemsByType } from "@/lib/collection-sections";
import { getCollection } from "@/lib/db/collections";
import { getCollectionItems } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";
import { collectionIdSchema } from "@/lib/validations/collections";

interface CollectionDetailProps {
  collectionId: string;
}

// A collection's header and its items, one section per type. A malformed id, a missing
// collection and another user's collection all answer 404.
export async function CollectionDetail({ collectionId }: CollectionDetailProps) {
  if (!collectionIdSchema.safeParse(collectionId).success) notFound();

  const userId = await getCurrentUserId();
  const [collection, items] = await Promise.all([
    getCollection(userId, collectionId),
    getCollectionItems(userId, collectionId),
  ]);
  if (!collection) notFound();

  const countLabel = `${items.length} ${items.length === 1 ? "item" : "items"}`;

  return (
    <>
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-2xl font-semibold break-words">{collection.name}</h1>
          {collection.description && (
            <p className="text-sm text-muted-foreground whitespace-pre-line">{collection.description}</p>
          )}
          <p className="text-xs text-muted-foreground tabular-nums">{countLabel}</p>
        </div>
        <CollectionHeaderActions collection={collection} itemCount={items.length} />
      </header>

      {items.length === 0 ? (
        <EmptyState message="No items in this collection yet." />
      ) : (
        groupItemsByType(items).map((section) => (
          <CollectionTypeSection key={section.type ?? "other"} section={section} />
        ))
      )}
    </>
  );
}
