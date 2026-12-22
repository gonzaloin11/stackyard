import { Image as ImageIcon } from "lucide-react";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemFavoriteButton } from "@/components/items/ItemFavoriteButton";
import { PinnedIcon } from "@/components/items/PinnedIcon";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { shortDateFormat } from "@/lib/date-format";
import { itemFileUrl } from "@/lib/files";
import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/types/items";

interface ImageCardProps {
  item: ItemSummary;
}

// An image item as a gallery tile: a 16:9 thumbnail above the title and date
export function ImageCard({ item }: ImageCardProps) {
  const date = item.lastUsedAt ?? item.updatedAt;

  return (
    <Card className="group relative h-full pt-0 transition-colors duration-150 hover:bg-muted/40">
      <div className="relative aspect-video overflow-hidden bg-muted">
        {/* Placeholder while the image loads; the image covers it once it arrives */}
        <ImageIcon aria-hidden className="absolute inset-0 m-auto size-8 text-muted-foreground/30" />
        {/* A plain img: the source is an authenticated redirect to a signed R2 URL with unknown
            dimensions, which next/image can't optimize. Empty alt: the title below names the item */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={itemFileUrl(item.id)}
          alt=""
          loading="lazy"
          decoding="async"
          className="relative size-full object-cover transition-transform duration-300 group-focus-within:scale-105 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-focus-within:scale-100 motion-reduce:group-hover:scale-100"
        />
      </div>
      {/* minmax(0,1fr) so a long title truncates instead of widening the header */}
      <CardHeader className="grid-cols-[minmax(0,1fr)]">
        <CardTitle className="flex min-w-0 items-center gap-2">
          <ImageIcon aria-hidden className={cn("size-4 shrink-0", ITEM_TYPE_META.image.textClass)} />
          <ItemDrawerTrigger item={item} className="after:rounded-xl max-sm:-my-1.5 max-sm:py-1.5">
            {item.title}
          </ItemDrawerTrigger>
          <time
            dateTime={date.toISOString()}
            className="ml-auto shrink-0 text-xs font-normal text-muted-foreground tabular-nums"
          >
            {shortDateFormat.format(date)}
          </time>
          {item.isPinned && <PinnedIcon />}
          <ItemFavoriteButton id={item.id} title={item.title} isFavorite={item.isFavorite} className="size-8 shrink-0 sm:size-6" />
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
