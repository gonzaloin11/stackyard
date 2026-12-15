import type { Metadata } from "next";
import { Suspense } from "react";
import { FolderOpen } from "lucide-react";
import { RequireSession } from "@/components/auth/RequireSession";
import { COLLECTION_GRID_CLASS } from "@/components/collections/CollectionGrid";
import { CollectionsList } from "@/components/collections/CollectionsList";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";

export const metadata: Metadata = { title: "Collections · DevStash" };

export default function CollectionsPage({ searchParams }: PageProps<"/collections">) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="flex items-center gap-2 text-2xl font-semibold">
        <FolderOpen aria-hidden className="size-6 text-muted-foreground" />
        Collections
      </h1>

      <Suspense fallback={null}>
        <RequireSession callbackUrl="/collections" />
      </Suspense>

      <Suspense
        fallback={<CardGridSkeleton count={6} className={COLLECTION_GRID_CLASS} cardClassName="h-32 rounded-xl" />}
      >
        <CollectionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
