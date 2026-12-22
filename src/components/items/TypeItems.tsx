import { redirect } from "next/navigation";
import { ProUpsell } from "@/components/billing/ProUpsell";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { FileItems } from "@/components/items/FileItems";
import { ImageCard } from "@/components/items/ImageCard";
import { ItemCard } from "@/components/items/ItemCard";
import { ITEM_GRID_CLASS } from "@/components/items/item-layout-classes";
import { Pagination } from "@/components/shared/Pagination";
import { UPGRADE_HREF } from "@/lib/constants/billing";
import { ITEM_TYPE_META, type SystemTypeSlug } from "@/lib/constants/item-types";
import { getItemsByType } from "@/lib/db/items";
import { hasUserProAccess } from "@/lib/db/usage-limits";
import { getCurrentUserId } from "@/lib/db/users";
import { parsePageParam } from "@/lib/pagination";
import type { SearchParams } from "@/types/routing";

interface TypeItemsProps {
  type: SystemTypeSlug;
  searchParams: SearchParams;
  // The list's URL, for the page links
  path: string;
}

export async function TypeItems({ type, searchParams, path }: TypeItemsProps) {
  const page = parsePageParam((await searchParams).page);

  // Files show as a list of rows, which needs each file's name and size
  if (type === "file") return <FileItems page={page} path={path} />;

  const userId = await getCurrentUserId();
  const isImage = type === "image";
  const [result, hasPro] = await Promise.all([
    getItemsByType(userId, type, page),
    isImage ? hasUserProAccess(userId) : true,
  ]);

  if (result.total === 0) {
    // Nothing saved to show: the upgrade page explains what Pro adds
    if (!hasPro) redirect(UPGRADE_HREF);
    return <EmptyState message={`No ${ITEM_TYPE_META[type].label.toLowerCase()} yet.`} />;
  }

  // Images show as a thumbnail gallery; every other type as text cards
  const Card = isImage ? ImageCard : ItemCard;

  return (
    <>
      {/* A downgraded user keeps what they saved: a note above the list, on the first page only */}
      {!hasPro && result.page === 1 && <ProUpsell type="image" />}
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
