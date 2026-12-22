import { EmptyState } from "@/components/dashboard/EmptyState";
import { FavoriteCollectionRow } from "@/components/favorites/FavoriteCollectionRow";
import { FavoriteItemRow } from "@/components/favorites/FavoriteItemRow";
import { FavoritesSection } from "@/components/favorites/FavoritesSection";
import { FAVORITES_LIMIT } from "@/lib/constants/pagination";
import { getFavoriteCollectionList } from "@/lib/db/collections";
import { getFavoriteItems } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";
import { parseFavoritesSort, sortFavoriteCollections, sortFavoriteItems } from "@/lib/favorites-sort";
import type { SearchParams } from "@/types/routing";

const LIMIT_NOTE = `Showing the ${FAVORITES_LIMIT} most recently updated.`;

interface FavoritesListProps {
  searchParams: SearchParams;
}

// /favorites: the signed-in user's favorite items and collections, in the ?sort order (newest
// edit first by default). The queries load the newest ones up to the cap; the sort reorders
// those. Reads the session and ?sort, so it renders inside the page's <Suspense>.
export async function FavoritesList({ searchParams }: FavoritesListProps) {
  const sort = parseFavoritesSort((await searchParams).sort);
  const userId = await getCurrentUserId();
  const [favoriteItems, favoriteCollections] = await Promise.all([
    getFavoriteItems(userId),
    getFavoriteCollectionList(userId),
  ]);
  const items = sortFavoriteItems(favoriteItems, sort);
  const collections = sortFavoriteCollections(favoriteCollections, sort);

  if (items.length === 0 && collections.length === 0) {
    return <EmptyState message="No favorites yet. Star an item or a collection to find it here." />;
  }

  return (
    <div className="flex flex-col gap-8 font-mono text-sm">
      <FavoritesSection
        id="favorite-items"
        title="Items"
        count={items.length}
        note={items.length === FAVORITES_LIMIT ? LIMIT_NOTE : undefined}
        emptyMessage="No favorite items."
      >
        {items.map((item) => (
          <FavoriteItemRow key={item.id} item={item} />
        ))}
      </FavoritesSection>
      <FavoritesSection
        id="favorite-collections"
        title="Collections"
        count={collections.length}
        note={collections.length === FAVORITES_LIMIT ? LIMIT_NOTE : undefined}
        emptyMessage="No favorite collections."
      >
        {collections.map((collection) => (
          <FavoriteCollectionRow key={collection.id} collection={collection} />
        ))}
      </FavoritesSection>
    </div>
  );
}
