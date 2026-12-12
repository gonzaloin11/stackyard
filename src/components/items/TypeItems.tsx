import { EmptyState } from "@/components/dashboard/EmptyState";
import { ItemCard } from "@/components/items/ItemCard";
import { ITEM_TYPE_META, type SystemTypeSlug } from "@/lib/constants/item-types";
import { getItemsByType } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";

export const ITEM_GRID_CLASS = "grid gap-4 md:grid-cols-2 xl:grid-cols-3";

interface TypeItemsProps {
  type: SystemTypeSlug;
}

export async function TypeItems({ type }: TypeItemsProps) {
  const userId = await getCurrentUserId();
  const items = await getItemsByType(userId, type);

  if (items.length === 0) {
    return <EmptyState message={`No ${ITEM_TYPE_META[type].label.toLowerCase()} yet.`} />;
  }

  return (
    <ul className={ITEM_GRID_CLASS}>
      {items.map((item) => (
        <li key={item.id}>
          <ItemCard item={item} />
        </li>
      ))}
    </ul>
  );
}
