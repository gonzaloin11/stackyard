"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface EditorTab<T extends string> {
  id: T;
  label: string;
}

interface EditorTabListProps<T extends string> {
  tabs: readonly EditorTab<T>[];
  value: T;
  onChange: (next: T) => void;
  // The tablist's accessible name
  label: string;
  // useId() of the editor, so its panels can carry the matching ids
  baseId: string;
}

// The ids that tie one tab to its panel
export function editorTabIds(baseId: string, which: string): { tabId: string; panelId: string } {
  return { tabId: `${baseId}-${which}-tab`, panelId: `${baseId}-${which}-panel` };
}

// The tabs in an editor header (Code / Explain, Write / Preview). Arrow keys move between them, as
// in the WAI-ARIA tabs pattern; only the selected tab is in the tab order.
export function EditorTabList<T extends string>({ tabs, value, onChange, label, baseId }: EditorTabListProps<T>) {
  const tabRefs = useRef(new Map<T, HTMLButtonElement>());

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.id === value);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length].id;
    onChange(next);
    tabRefs.current.get(next)?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className="flex gap-1">
      {tabs.map(({ id: which, label: tabLabel }) => {
        const { tabId, panelId } = editorTabIds(baseId, which);
        return (
          <button
            key={which}
            ref={(element) => {
              if (element) tabRefs.current.set(which, element);
              else tabRefs.current.delete(which);
            }}
            type="button"
            role="tab"
            id={tabId}
            aria-selected={value === which}
            aria-controls={panelId}
            tabIndex={value === which ? 0 : -1}
            onClick={() => onChange(which)}
            onKeyDown={handleKeyDown}
            className={cn(
              "rounded-md px-2 py-0.5 text-[13px] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
              value === which && "bg-white/10 text-foreground",
            )}
          >
            {tabLabel}
          </button>
        );
      })}
    </div>
  );
}
