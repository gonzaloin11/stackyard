import Link from "next/link";
import { Star } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import type { CollectionSummary } from "@/lib/db/collections";
import { cn } from "@/lib/utils";

interface CollectionCardProps {
  collection: CollectionSummary;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const countLabel = `${collection.itemCount} ${collection.itemCount === 1 ? "item" : "items"}`;
  // The most-used type colors the border; empty collections keep the neutral ring
  const mainType = collection.types[0];

  return (
    <Link
      href={`/collections/${collection.id}`}
      className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card
        className={cn(
          "h-full transition duration-150 ease-out group-hover:-translate-y-0.5 group-hover:bg-muted/40",
          mainType ? ITEM_TYPE_META[mainType].ringClass : "group-hover:ring-foreground/20"
        )}
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="truncate">{collection.name}</span>
            {collection.isFavorite && (
              <Star aria-label="Favorite" className="size-3.5 shrink-0 fill-note text-note" />
            )}
          </CardTitle>
          <CardDescription className="line-clamp-2">{collection.description}</CardDescription>
        </CardHeader>
        <div className="mt-auto flex items-center justify-between gap-2 px-4">
          <p className="text-xs text-muted-foreground">{countLabel}</p>
          <ul className="flex items-center gap-1">
            {collection.types.map((type) => {
              const { icon: Icon, label, textClass } = ITEM_TYPE_META[type];
              return (
                <li key={type} className="flex size-6 items-center justify-center rounded-md bg-muted">
                  <Icon aria-label={label} className={cn("size-3.5", textClass)} />
                </li>
              );
            })}
          </ul>
        </div>
      </Card>
    </Link>
  );
}
