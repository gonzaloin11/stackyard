import { EmptyState } from "@/components/dashboard/EmptyState";
import { ItemRow } from "@/components/dashboard/ItemRow";
import type { ItemSummary } from "@/lib/db/items";

interface ItemListProps {
  items: ItemSummary[];
  emptyMessage: string;
}

export function ItemList({ items, emptyMessage }: ItemListProps) {
  if (items.length === 0) return <EmptyState message={emptyMessage} />;

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl ring-1 ring-foreground/10">
      {items.map((item) => (
        <ItemRow key={item.id} item={item} />
      ))}
    </ul>
  );
}
