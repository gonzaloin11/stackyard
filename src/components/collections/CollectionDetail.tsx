import { notFound } from "next/navigation";
import { CollectionHeaderActions } from "@/components/collections/CollectionHeaderActions";
import { CollectionTypeSection } from "@/components/collections/CollectionTypeSection";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageTitle } from "@/components/layout/PageTitle";
import { Pagination } from "@/components/shared/Pagination";
import { groupItemsByType } from "@/lib/collection-sections";
import { getCollection } from "@/lib/db/collections";
import { getCollectionItems } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";
import { pluralize } from "@/lib/pluralize";
import { collectionIdSchema } from "@/lib/validations/collections";
import type { SearchParams } from "@/types/routing";

interface CollectionDetailProps {
  collectionId: string;
  searchParams: SearchParams;
}

// A collection's header and one page of its items (newest edit first), split into one section per
// type. A malformed id, a missing collection and another user's collection all answer 404.
export async function CollectionDetail({ collectionId, searchParams }: CollectionDetailProps) {
  if (!collectionIdSchema.safeParse(collectionId).success) notFound();

  const page = parsePageParam((await searchParams).page);
  const userId = await getCurrentUserId();
  const [collection, result] = await Promise.all([
    getCollection(userId, collectionId),
    getCollectionItems(userId, collectionId, page),
  ]);
  if (!collection) notFound();

  const { total } = result;
  const countLabel = pluralize(total, "item");

  return (
    <>
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <PageTitle className="block break-words">{collection.name}</PageTitle>
          {collection.description && (
            <p className="text-sm text-muted-foreground whitespace-pre-line">{collection.description}</p>
          )}
          <p className="text-xs text-muted-foreground tabular-nums">{countLabel}</p>
        </div>
        <CollectionHeaderActions collection={collection} itemCount={total} />
      </header>

      {total === 0 ? (
        <EmptyState message="No items in this collection yet." />
      ) : (
        groupItemsByType(result.items).map((section) => (
          <CollectionTypeSection key={section.type ?? "other"} section={section} />
        ))
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        path={`/collections/${encodeURIComponent(collectionId)}`}
      />
    </>
  );
}
