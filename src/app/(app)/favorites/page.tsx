import type { Metadata } from "next";
import { Suspense } from "react";
import { Star } from "lucide-react";
import { RequireSession } from "@/components/auth/RequireSession";
import { FavoritesList } from "@/components/favorites/FavoritesList";
import { FavoritesSkeleton } from "@/components/favorites/FavoritesSkeleton";
import { FavoritesSortSelect } from "@/components/favorites/FavoritesSortSelect";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Favorites · Stackyard" };

export default function FavoritesPage({ searchParams }: PageProps<"/favorites">) {
  return (
    <PageContainer className="*:max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <PageTitle icon={<Star aria-hidden className="size-6 fill-note text-note" />}>Favorites</PageTitle>
        {/* Reads ?sort; the fallback holds its place so the heading row doesn't shift */}
        <Suspense fallback={<div aria-hidden className="h-8 w-44" />}>
          <FavoritesSortSelect />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <RequireSession callbackUrl="/favorites" />
      </Suspense>

      <Suspense fallback={<FavoritesSkeleton />}>
        <FavoritesList searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
