import { Image as ImageIcon } from "lucide-react";
import { createElement, type ReactNode } from "react";
import { fileIcon } from "@/lib/file-icons";
import { formatFileSize } from "@/lib/files";
import { cn } from "@/lib/utils";

interface FilePreviewProps {
  name: string;
  size: number | null;
  mimeType: string | null;
  // Shown above the file info: an object URL for a fresh upload, the item's file route for a saved one
  imageSrc?: string | null;
  // Buttons on the right of the file info (Download, Remove, Replace)
  actions?: ReactNode;
  className?: string;
}

// An image preview (images only) above the file's name, size and type
export function FilePreview({ name, size, mimeType, imageSrc, actions, className }: FilePreviewProps) {
  // Images by type; other files by extension, as in the files list
  const icon = mimeType?.startsWith("image/") ? ImageIcon : fileIcon(name);

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border", className)}>
      {imageSrc && (
        <div className="flex justify-center bg-muted/40 p-3">
          {/* A plain img: the source is an object URL or an authenticated redirect to a signed R2
              URL with unknown dimensions, which next/image can't optimize */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc} alt={name} className="max-h-64 w-auto max-w-full rounded object-contain" />
        </div>
      )}
      <div className="flex items-center gap-3 p-3">
        {createElement(icon, { "aria-hidden": true, className: "size-5 shrink-0 text-muted-foreground" })}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={name}>
            {name}
          </p>
          <p className="text-[13px] text-muted-foreground">
            {[size !== null ? formatFileSize(size) : null, mimeType].filter(Boolean).join(" · ")}
          </p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
    </div>
  );
}
