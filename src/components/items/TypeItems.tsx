import { EmptyState } from "@/components/dashboard/EmptyState";
import { FileItems } from "@/components/items/FileItems";
import { ImageCard } from "@/components/items/ImageCard";
import { ItemCard } from "@/components/items/ItemCard";
import { ITEM_TYPE_META, type SystemTypeSlug } from "@/lib/constants/item-types";
import { getItemsByType } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";

export const ITEM_GRID_CLASS = "grid gap-4 md:grid-cols-2 xl:grid-cols-3";

interface TypeItemsProps {
  type: SystemTypeSlug;
}

export async function TypeItems({ type }: TypeItemsProps) {
  // Files show as a list of rows, which needs each file's name and size
  if (type === "file") return <FileItems />;

  const userId = await getCurrentUserId();
  const items = await getItemsByType(userId, type);

  if (items.length === 0) {
    return <EmptyState message={`No ${ITEM_TYPE_META[type].label.toLowerCase()} yet.`} />;
  }

  // Images show as a thumbnail gallery; every other type as text cards
  const Card = type === "image" ? ImageCard : ItemCard;

  return (
    <ul className={ITEM_GRID_CLASS}>
      {items.map((item) => (
        <li key={item.id}>
          <Card item={item} />
        </li>
      ))}
    </ul>
  );
}
