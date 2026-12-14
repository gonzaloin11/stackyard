"use client";

import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COPY_LABELS, useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

interface ItemCopyButtonProps {
  text: string;
  // Names the item in the button's label, since a list has one copy button per card
  title: string;
}

// A card's quick copy button. It sits above the title button's ::after overlay (relative z-10),
// so a click copies instead of opening the drawer.
export function ItemCopyButton({ text, title }: ItemCopyButtonProps) {
  const { status, copy } = useCopyToClipboard();

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => void copy(text)}
        aria-label={status === "idle" ? `Copy ${title}` : COPY_LABELS[status]}
        title="Copy"
        className="relative z-10 text-muted-foreground"
      >
        {status === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
      <span role="status" className="sr-only">
        {status === "idle" ? "" : COPY_LABELS[status]}
      </span>
    </>
  );
}
