import type { Metadata } from "next";
import { Suspense } from "react";
import { FolderOpen } from "lucide-react";
import { RequireSession } from "@/components/auth/RequireSession";
import { COLLECTION_GRID_CLASS } from "@/components/collections/CollectionGrid";
import { CollectionsList } from "@/components/collections/CollectionsList";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Collections · Stackyard" };

export default function CollectionsPage({ searchParams }: PageProps<"/collections">) {
  return (
    <PageContainer>
      <PageTitle icon={<FolderOpen aria-hidden className="size-6 text-muted-foreground" />}>Collections</PageTitle>

      <Suspense fallback={null}>
        <RequireSession callbackUrl="/collections" />
      </Suspense>

      <Suspense
        fallback={<CardGridSkeleton count={6} className={COLLECTION_GRID_CLASS} cardClassName="h-32 rounded-xl" />}
      >
        <CollectionsList searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
