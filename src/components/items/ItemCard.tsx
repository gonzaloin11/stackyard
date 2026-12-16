import { File } from "lucide-react";
import { ItemCopyButton } from "@/components/items/ItemCopyButton";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemFavoriteButton } from "@/components/items/ItemFavoriteButton";
import { PinnedIcon } from "@/components/items/PinnedIcon";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { shortDateFormat } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import type { ItemCardSummary } from "@/types/items";

interface ItemCardProps {
  item: ItemCardSummary;
}

export function ItemCard({ item }: ItemCardProps) {
  // The trigger is a client component: passing copyText to it too would send the content twice
  const { copyText, ...summary } = item;
  const date = item.lastUsedAt ?? item.updatedAt;
  // Custom types have no icon or color yet: they fall back to a neutral look
  const meta = item.type ? ITEM_TYPE_META[item.type] : undefined;
  const Icon = meta?.icon ?? File;

  return (
    <Card
      className={cn(
        "relative h-full border-l-4 transition-colors duration-150 hover:bg-muted/40",
        meta?.borderClass ?? "border-l-border"
      )}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon aria-hidden className={cn("size-4 shrink-0", meta?.textClass ?? "text-muted-foreground")} />
          <ItemDrawerTrigger item={summary} className="after:rounded-xl">
            {item.title}
          </ItemDrawerTrigger>
        </CardTitle>
        <CardDescription className="line-clamp-2">{item.description}</CardDescription>
      </CardHeader>
      <div className="mt-auto flex items-end justify-between gap-2 px-4">
        <ul className="flex min-w-0 flex-wrap gap-1">
          {item.tags.map((tag) => (
            <li key={tag}>
              <Badge variant="outline">{tag}</Badge>
            </li>
          ))}
        </ul>
        <div className="flex shrink-0 items-center gap-1">
          {item.isPinned && <PinnedIcon />}
          <time dateTime={date.toISOString()} className="text-xs text-muted-foreground tabular-nums">
            {shortDateFormat.format(date)}
          </time>
          <ItemFavoriteButton id={item.id} title={item.title} isFavorite={item.isFavorite} />
          {copyText && <ItemCopyButton text={copyText} title={item.title} />}
        </div>
      </div>
    </Card>
  );
}
