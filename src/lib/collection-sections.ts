import { SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";

export interface TypeSection<T> {
  // null holds custom types, which have no icon, color or layout of their own yet
  type: SystemTypeSlug | null;
  items: T[];
}

// Splits a collection's items into one section per type present, in the sidebar's type order with
// custom types last. Items keep their order inside each section.
export function groupItemsByType<T extends { type: SystemTypeSlug | null }>(items: T[]): TypeSection<T>[] {
  const order: (SystemTypeSlug | null)[] = [...SYSTEM_TYPE_SLUGS, null];

  return order
    .map((type) => ({ type, items: items.filter((item) => item.type === type) }))
    .filter((section) => section.items.length > 0);
}
