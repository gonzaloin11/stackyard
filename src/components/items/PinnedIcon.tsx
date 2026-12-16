import { Pin } from "lucide-react";
import { cn } from "@/lib/utils";

interface PinnedIconProps {
  className?: string;
}

// A pinned item's marker on cards and rows. Static: pinning happens in the item drawer. No
// tooltip: the title button's overlay covers the card, so it would never show.
export function PinnedIcon({ className }: PinnedIconProps) {
  return (
    <span className={cn("inline-flex shrink-0 text-muted-foreground", className)}>
      <Pin aria-hidden className="size-3.5 fill-current" />
      <span className="sr-only">Pinned</span>
    </span>
  );
}
