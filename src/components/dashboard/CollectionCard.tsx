import Link from "next/link";
import { Star } from "lucide-react";
import { CollectionCardMenu } from "@/components/collections/CollectionCardMenu";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import type { CollectionSummary } from "@/lib/db/collections";
import { pluralize } from "@/lib/pluralize";
import { cn } from "@/lib/utils";

interface CollectionCardProps {
  collection: CollectionSummary;
}

// The title link's ::after stretches over the card, so a click anywhere opens the collection,
// while the three-dots menu sits above it (a button can't live inside a link)
export function CollectionCard({ collection }: CollectionCardProps) {
  const countLabel = pluralize(collection.itemCount, "item");
  // The most-used type colors the border; empty collections keep the neutral ring
  const mainType = collection.types[0];

  return (
    <Card
      className={cn(
        "group relative h-full transition duration-150 ease-out hover:-translate-y-0.5 hover:bg-muted/40 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        mainType ? ITEM_TYPE_META[mainType].ringClass : "hover:ring-foreground/20"
      )}
    >
      <CardHeader className="grid-cols-[1fr_auto]">
        <CardTitle className="flex min-w-0 items-center gap-2">
          <Link
            href={`/collections/${collection.id}`}
            className="truncate outline-none after:absolute after:inset-0 after:rounded-xl max-sm:-my-1.5 max-sm:py-1.5"
          >
            {collection.name}
          </Link>
          {collection.isFavorite && (
            <Star aria-label="Favorite" className="size-3.5 shrink-0 fill-note text-note" />
          )}
        </CardTitle>
        <CollectionCardMenu collection={collection} itemCount={collection.itemCount} />
        <CardDescription className="col-span-2 line-clamp-2">{collection.description}</CardDescription>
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
  );
}
