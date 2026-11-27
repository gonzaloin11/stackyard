import Link from "next/link";
import { Star } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CollectionSummary } from "@/lib/dashboard";

interface CollectionCardProps {
  collection: CollectionSummary;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const countLabel = `${collection.itemCount} ${collection.itemCount === 1 ? "item" : "items"}`;

  return (
    <Link
      href={`/collections/${collection.id}`}
      className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full transition duration-150 ease-out group-hover:-translate-y-0.5 group-hover:bg-muted/40 group-hover:ring-foreground/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="truncate">{collection.name}</span>
            {collection.isFavorite && (
              <Star aria-label="Favorite" className="size-3.5 shrink-0 fill-note text-note" />
            )}
          </CardTitle>
          <CardDescription className="line-clamp-2">{collection.description}</CardDescription>
        </CardHeader>
        <p className="mt-auto px-4 text-xs text-muted-foreground">{countLabel}</p>
      </Card>
    </Link>
  );
}
