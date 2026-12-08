import { isSystemTypeSlug, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import { prisma } from "@/lib/prisma";

export interface ItemTypeSummary {
  id: string;
  name: SystemTypeSlug;
}

// System types belong to no user (userId is null), so there is no user to filter by.
// Ordered like SYSTEM_TYPE_SLUGS, since the table has no sort column.
export async function getSystemItemTypes(): Promise<ItemTypeSummary[]> {
  const types = await prisma.itemType.findMany({
    where: { isSystem: true, userId: null },
    select: { id: true, name: true },
  });

  return types
    .flatMap((type) => (isSystemTypeSlug(type.name) ? [{ id: type.id, name: type.name }] : []))
    .sort((a, b) => SYSTEM_TYPE_SLUGS.indexOf(a.name) - SYSTEM_TYPE_SLUGS.indexOf(b.name));
}
