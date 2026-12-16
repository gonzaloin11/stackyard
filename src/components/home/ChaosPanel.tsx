"use client";

import { useRef } from "react";
import { useChaosMotion } from "@/hooks/use-chaos-motion";
import { CHAOS_TOOLS } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { HeroPanel, PANEL_CONTENT_CLASS } from "./HeroPanel";
import { TOOL_MARKS } from "./ToolMarks";
import { RAISED_SURFACE_CLASS, STRONG_BORDER_CLASS } from "./home-classes";

// The "before" picture: the tools developers scatter knowledge across, drifting and dodging the cursor.
// The tiles start where their classes put them, so the box looks right before the animation runs.
export function ChaosPanel() {
  const fieldRef = useRef<HTMLDivElement>(null);
  useChaosMotion(fieldRef);

  return (
    <HeroPanel
      label="Your knowledge today..."
      className={cn(
        "border-dashed bg-[repeating-linear-gradient(-45deg,transparent_0_14px,rgb(255_255_255/0.018)_14px_15px)] max-md:h-[360px]",
        STRONG_BORDER_CLASS
      )}
    >
      {/* Decorative: the caption says what the picture is */}
      <div ref={fieldRef} aria-hidden className={cn(PANEL_CONTENT_CLASS, "touch-pan-y")}>
        {CHAOS_TOOLS.map(({ label, mark, positionClass }) => {
          const Mark = TOOL_MARKS[mark];
          return (
            <div
              key={label}
              data-tool
              className={cn(
                "absolute flex w-[100px] flex-col items-center gap-2 rounded-[10px] border px-1.5 pt-3.5 pb-2.5 shadow-[0_6px_18px_rgb(0_0_0/0.45)] will-change-[translate,rotate,scale] select-none sm:w-[120px]",
                RAISED_SURFACE_CLASS,
                STRONG_BORDER_CLASS,
                positionClass
              )}
            >
              <Mark className="size-[34px] text-neutral-300 sm:size-10" />
              <span className="max-w-full truncate font-mono text-xs text-muted-foreground/70">{label}</span>
            </div>
          );
        })}
      </div>
    </HeroPanel>
  );
}
