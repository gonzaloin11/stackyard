import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { CollectionDetail } from "@/components/collections/CollectionDetail";
import { ItemGridSkeleton } from "@/components/items/ItemsByTypeContent";
import { Skeleton } from "@/components/ui/skeleton";
import type { SearchParams } from "@/types/routing";

interface CollectionContentProps {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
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
      <ItemGridSkeleton />
    </>
  );
}
