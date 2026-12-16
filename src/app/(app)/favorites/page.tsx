import type { Metadata } from "next";
import { Suspense } from "react";
import { Star } from "lucide-react";
import { RequireSession } from "@/components/auth/RequireSession";
import { FavoritesList } from "@/components/favorites/FavoritesList";
import { FavoritesSkeleton } from "@/components/favorites/FavoritesSkeleton";

export const metadata: Metadata = { title: "Favorites · DevStash" };

export default function FavoritesPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <h1 className="flex items-center gap-2 text-2xl font-semibold">
        <Star aria-hidden className="size-6 fill-note text-note" />
        Favorites
      </h1>

      <Suspense fallback={null}>
        <RequireSession callbackUrl="/favorites" />
      </Suspense>

      <Suspense fallback={<FavoritesSkeleton />}>
        <FavoritesList />
      </Suspense>
    </div>
  );
}
