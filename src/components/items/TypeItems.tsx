import { EmptyState } from "@/components/dashboard/EmptyState";
import { FileItems } from "@/components/items/FileItems";
import { ImageCard } from "@/components/items/ImageCard";
import { ItemCard } from "@/components/items/ItemCard";
import { Pagination } from "@/components/shared/Pagination";
import { ITEM_TYPE_META, type SystemTypeSlug } from "@/lib/constants/item-types";
import { getItemsByType } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";

export const ITEM_GRID_CLASS = "grid gap-4 md:grid-cols-2 xl:grid-cols-3";

interface TypeItemsProps {
  type: SystemTypeSlug;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  // The list's URL, for the page links
  path: string;
}

export async function TypeItems({ type, searchParams, path }: TypeItemsProps) {
  const page = parsePageParam((await searchParams).page);

  // Files show as a list of rows, which needs each file's name and size
  if (type === "file") return <FileItems page={page} path={path} />;

  const userId = await getCurrentUserId();
  const result = await getItemsByType(userId, type, page);

  if (result.total === 0) {
    return <EmptyState message={`No ${ITEM_TYPE_META[type].label.toLowerCase()} yet.`} />;
  }

  // Images show as a thumbnail gallery; every other type as text cards
  const Card = type === "image" ? ImageCard : ItemCard;

  return (
    <>
      <ul className={ITEM_GRID_CLASS}>
        {result.items.map((item) => (
          <li key={item.id}>
            <Card item={item} />
          </li>
        ))}
      </ul>
      <Pagination page={result.page} totalPages={result.totalPages} path={path} />
    </>
  );
}
