import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { shortDateFormat } from "@/lib/date-format";
import { pluralize } from "@/lib/pluralize";
import type { FavoriteCollection } from "@/types/collections";

interface FavoriteCollectionRowProps {
  collection: FavoriteCollection;
}

// One dense row: folder icon, name, item count, type tag and last update. The name link's ::after
// covers the row, so a click anywhere opens the collection.
export function FavoriteCollectionRow({ collection }: FavoriteCollectionRowProps) {
  const countLabel = pluralize(collection.itemCount, "item");

  return (
    <li className="relative flex items-center gap-3 px-3 py-2 sm:py-1.5 transition-colors duration-150 focus-within:bg-muted/50 hover:bg-muted/50">
      <FolderOpen aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <Link
        href={`/collections/${collection.id}`}
        className="min-w-0 flex-1 truncate outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
      >
        {collection.name}
      </Link>
      <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums sm:inline">{countLabel}</span>
      <span className="shrink-0 rounded-sm border border-border px-1.5 text-[11px] leading-5 text-muted-foreground lowercase">
        collection
      </span>
      <time
        dateTime={collection.updatedAt.toISOString()}
        className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums"
      >
        {shortDateFormat.format(collection.updatedAt)}
      </time>
    </li>
  );
}
