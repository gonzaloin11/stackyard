import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { CollectionContent, CollectionSkeleton } from "@/components/collections/CollectionContent";
import { PageContainer } from "@/components/layout/PageContainer";

// The collection's name needs the database, so the tab title stays generic
export const metadata: Metadata = { title: "Collection · Stackyard" };

export default function CollectionPage({ params, searchParams }: PageProps<"/collections/[id]">) {
  return (
    <PageContainer>
      <Link
        href="/collections"
        className="flex w-fit items-center gap-1 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All collections
      </Link>

      <Suspense fallback={<CollectionSkeleton />}>
        <CollectionContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
