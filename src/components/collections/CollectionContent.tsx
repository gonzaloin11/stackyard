import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { CollectionDetail } from "@/components/collections/CollectionDetail";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { ITEM_GRID_CLASS } from "@/components/items/TypeItems";
import { Skeleton } from "@/components/ui/skeleton";

interface CollectionContentProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the route param, so it renders inside the page's <Suspense>: awaiting params above the
// boundary would pull URL data into the shell that every collection link shares
export async function CollectionContent({ params, searchParams }: CollectionContentProps) {
  const { id } = await params;

  return (
    <>
      <Suspense fallback={null}>
        <RequireSession callbackUrl={`/collections/${encodeURIComponent(id)}`} />
      </Suspense>

      <Suspense fallback={<CollectionSkeleton />}>
        <CollectionDetail collectionId={id} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

export function CollectionSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-56 rounded-lg" />
      <CardGridSkeleton count={6} className={ITEM_GRID_CLASS} cardClassName="h-32 rounded-xl" />
    </>
  );
}
