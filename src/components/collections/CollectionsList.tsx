import { CollectionGrid } from "@/components/collections/CollectionGrid";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { getCollections } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";

interface CollectionsListProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// /collections: one page of the signed-in user's collections. Reads ?page, so it renders inside
// the page's <Suspense>.
export async function CollectionsList({ searchParams }: CollectionsListProps) {
  const page = parsePageParam((await searchParams).page);
  const userId = await getCurrentUserId();
  const result = await getCollections(userId, page);

  if (result.total === 0) {
    return <EmptyState message="No collections yet. Create one with New collection in the top bar." />;
  }

  return (
    <>
      <CollectionGrid collections={result.items} />
      <Pagination page={result.page} totalPages={result.totalPages} path="/collections" />
    </>
  );
}
