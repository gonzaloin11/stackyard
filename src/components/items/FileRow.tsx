import { Download } from "lucide-react";
import { createElement } from "react";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemFavoriteButton } from "@/components/items/ItemFavoriteButton";
import { PinnedIcon } from "@/components/items/PinnedIcon";
import { buttonVariants } from "@/components/ui/button";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { shortDateFormat } from "@/lib/date-format";
import { fileIcon } from "@/lib/file-icons";
import { formatFileSize, itemFileUrl } from "@/lib/files";
import { cn } from "@/lib/utils";
import type { FileItemSummary } from "@/types/items";

interface FileRowProps {
  item: FileItemSummary;
}

// A file item as a list row: icon, title and file name, size, upload date and a Download link.
// From md up the size and date sit in their own columns; below that they stack under the name.
export function FileRow({ item }: FileRowProps) {
  const fileName = item.fileName ?? item.title;

  return (
    <div className="relative flex items-center gap-3 px-4 py-3 transition-colors duration-150 focus-within:bg-muted/40 hover:bg-muted/40">
      {/* createElement: the React Compiler lint rejects a component picked by a call during render */}
      {createElement(fileIcon(item.fileName), {
        "aria-hidden": true,
        className: cn("size-5 shrink-0", ITEM_TYPE_META.file.textClass),
      })}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:gap-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <ItemDrawerTrigger item={item} className="text-sm font-medium">
            {item.title}
          </ItemDrawerTrigger>
          {item.fileName && item.fileName !== item.title && (
            <span className="truncate text-xs text-muted-foreground" title={item.fileName}>
              {item.fileName}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums md:gap-4">
          {item.fileSize !== null && (
            <>
              <span className="md:w-16 md:text-right">{formatFileSize(item.fileSize)}</span>
              <span aria-hidden className="md:hidden">
                ·
              </span>
            </>
          )}
          <time dateTime={item.createdAt.toISOString()} className="md:w-14 md:text-right">
            <span className="sr-only">Uploaded </span>
            {shortDateFormat.format(item.createdAt)}
          </time>
        </div>
      </div>
      {item.isPinned && <PinnedIcon />}
      <ItemFavoriteButton id={item.id} title={item.title} isFavorite={item.isFavorite} className="size-10 md:size-7" />
      {/* Above the title button's ::after overlay, so a click downloads instead of opening the
          drawer. The file route redirects to R2 with Content-Disposition: attachment.
          40px below md for touch, 28px from md up */}
      <a
        href={itemFileUrl(item.id)}
        aria-label={`Download ${fileName}`}
        title="Download"
        className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "relative z-10 size-10 md:size-7")}
      >
        <Download aria-hidden />
      </a>
    </div>
  );
}
