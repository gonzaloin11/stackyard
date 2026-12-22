import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SURFACE_CLASS } from "./home-classes";

interface HeroPanelProps {
  label: string;
  className?: string;
  children: ReactNode;
}

// One of the two framed boxes in the hero ("Your knowledge today..." and "...with Stackyard").
// The content sits below the label, in an absolutely positioned area that starts at PANEL_CONTENT_CLASS.
export function HeroPanel({ label, className, children }: HeroPanelProps) {
  return (
    <figure className={cn("relative h-[420px] w-full overflow-hidden rounded-xl border", SURFACE_CLASS, className)}>
      <figcaption className="absolute top-3.5 left-4 z-10 font-mono text-xs font-medium text-muted-foreground">
        {label}
      </figcaption>
      {children}
    </figure>
  );
}

export const PANEL_CONTENT_CLASS = "absolute inset-x-0 top-[2.4rem] bottom-0";
