import { File } from "lucide-react";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { shortDateFormat } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/types/items";

interface FavoriteItemRowProps {
  item: ItemSummary;
}

// One dense row: type icon, title, type tag and last update. The title button's ::after covers
// the row, so a click anywhere opens the item drawer.
export function FavoriteItemRow({ item }: FavoriteItemRowProps) {
  // Custom types have no icon or color yet: they fall back to a neutral look
  const meta = item.type ? ITEM_TYPE_META[item.type] : undefined;
  const Icon = meta?.icon ?? File;

  return (
    <li className="relative flex items-center gap-3 px-3 py-2 sm:py-1.5 transition-colors duration-150 focus-within:bg-muted/50 hover:bg-muted/50">
      <Icon aria-hidden className={cn("size-4 shrink-0", meta?.textClass ?? "text-muted-foreground")} />
      <ItemDrawerTrigger item={item} className="flex-1">
        {item.title}
      </ItemDrawerTrigger>
      <span
        className={cn(
          "shrink-0 rounded-sm border border-current/30 px-1.5 text-[11px] leading-5 lowercase",
          meta?.textClass ?? "text-muted-foreground"
        )}
      >
        {meta?.singularLabel ?? "custom"}
      </span>
      <time
        dateTime={item.updatedAt.toISOString()}
        className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums"
      >
        {shortDateFormat.format(item.updatedAt)}
      </time>
    </li>
  );
}
