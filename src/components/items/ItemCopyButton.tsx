"use client";

import { CopyIconButton } from "@/components/items/CopyIconButton";

interface ItemCopyButtonProps {
  text: string;
  // Names the item in the button's label, since a list has one copy button per card
  title: string;
}

// A card's quick copy button. It sits above the title button's ::after overlay (relative z-10),
// so a click copies instead of opening the drawer.
export function ItemCopyButton({ text, title }: ItemCopyButtonProps) {
  return (
    <CopyIconButton text={text} idleLabel={`Copy ${title}`} title="Copy" className="relative z-10 text-muted-foreground" />
  );
}
