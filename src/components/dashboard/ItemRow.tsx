import { File } from "lucide-react";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { Badge } from "@/components/ui/badge";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { shortDateFormat } from "@/lib/date-format";
import type { ItemSummary } from "@/lib/db/items";
import { cn } from "@/lib/utils";

interface ItemRowProps {
  item: ItemSummary;
}

export function ItemRow({ item }: ItemRowProps) {
  const date = item.lastUsedAt ?? item.updatedAt;
  // Custom types have no icon or color yet: they fall back to a neutral look
  const meta = item.type ? ITEM_TYPE_META[item.type] : undefined;
  const Icon = meta?.icon ?? File;

  return (
    <li
      className={cn(
        "relative flex items-center gap-3 border-l-2 px-4 py-3 transition-colors duration-150 hover:bg-muted/40",
        meta?.borderClass ?? "border-l-border"
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
        <Icon aria-hidden className={cn("size-4", meta?.textClass ?? "text-muted-foreground")} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <ItemDrawerTrigger item={item} className="text-sm font-medium">
            {item.title}
          </ItemDrawerTrigger>
          {meta && (
            <span className={cn("shrink-0 text-xs font-medium", meta.textClass)}>
              {meta.singularLabel}
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">{item.description}</p>
      </div>
      <div className="hidden shrink-0 gap-1 sm:flex">
        {item.tags.map((tag) => (
          <Badge key={tag} variant="outline">
            {tag}
          </Badge>
        ))}
      </div>
      <time
        dateTime={date.toISOString()}
        className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums"
      >
        {shortDateFormat.format(date)}
      </time>
    </li>
  );
}
