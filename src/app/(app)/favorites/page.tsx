import type { Metadata } from "next";
import { Suspense } from "react";
import { Star } from "lucide-react";
import { RequireSession } from "@/components/auth/RequireSession";
import { FavoritesList } from "@/components/favorites/FavoritesList";
import { FavoritesSkeleton } from "@/components/favorites/FavoritesSkeleton";
import { FavoritesSortSelect } from "@/components/favorites/FavoritesSortSelect";

export const metadata: Metadata = { title: "Favorites · DevStash" };

export default function FavoritesPage({ searchParams }: PageProps<"/favorites">) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Star aria-hidden className="size-6 fill-note text-note" />
          Favorites
        </h1>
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
    </div>
  );
}
