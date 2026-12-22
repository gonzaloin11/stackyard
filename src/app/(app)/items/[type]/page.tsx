import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemGridSkeleton, ItemsByTypeContent } from "@/components/items/ItemsByTypeContent";
import { PageContainer } from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";
import { ITEM_TYPE_META, ITEM_TYPE_ROUTE_SEGMENTS, typeFromRouteSegment } from "@/lib/constants/item-types";

// The 7 system types are known at build time, so each page's shell is prerendered
export function generateStaticParams() {
  return ITEM_TYPE_ROUTE_SEGMENTS.map((type) => ({ type }));
}

export async function generateMetadata({ params }: PageProps<"/items/[type]">): Promise<Metadata> {
  const type = typeFromRouteSegment((await params).type);
  return { title: `${type ? ITEM_TYPE_META[type].label : "Items"} · Stackyard` };
}

export default function ItemsPage({ params, searchParams }: PageProps<"/items/[type]">) {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <>
            <Skeleton className="h-8 w-40 rounded-lg" />
            <ItemGridSkeleton />
          </>
        }
      >
        <ItemsByTypeContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
