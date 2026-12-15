import { FILE_LIST_CLASS } from "@/components/items/FileItems";
import { FileRow } from "@/components/items/FileRow";
import { ImageCard } from "@/components/items/ImageCard";
import { ItemCard } from "@/components/items/ItemCard";
import { ITEM_GRID_CLASS } from "@/components/items/TypeItems";
import type { TypeSection } from "@/lib/collection-sections";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import type { CollectionItem } from "@/types/items";

interface CollectionTypeSectionProps {
  section: TypeSection<CollectionItem>;
}

// One type's items on a collection page, in that type's own layout: file rows, image tiles or
// text cards, as on /items/[type]
export function CollectionTypeSection({ section }: CollectionTypeSectionProps) {
  const { type, items } = section;
  // Custom types have no label or color yet: they share one neutral section
  const meta = type ? ITEM_TYPE_META[type] : undefined;
  const headingId = `section-${type ?? "other"}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="flex items-center gap-2 text-sm font-medium">
        <span aria-hidden className={cn("size-2 rounded-full", meta?.bgClass ?? "bg-muted-foreground")} />
        {meta?.label ?? "Other"}
        <span className="font-normal text-muted-foreground tabular-nums">{items.length}</span>
      </h2>

      {type === "file" ? (
        <ul className={FILE_LIST_CLASS}>
          {items.map((item) => (
            <li key={item.id}>
              <FileRow item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={ITEM_GRID_CLASS}>
          {items.map((item) => (
            <li key={item.id}>{type === "image" ? <ImageCard item={item} /> : <ItemCard item={item} />}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
