import { ITEM_TYPE_META, SYSTEM_TYPE_SLUGS } from "@/lib/constants/item-types";
import { PREVIEW_CARDS } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { HeroPanel, PANEL_CONTENT_CLASS } from "./HeroPanel";
import { BRAND_GRADIENT_CLASS, RAISED_SURFACE_CLASS, STRONG_BORDER_CLASS } from "./home-classes";

// The "after" picture: a miniature, decorative Stackyard with the type sidebar and a grid of cards
export function DashboardPreview() {
  return (
    <HeroPanel
      label="...with Stackyard"
      className={cn("shadow-[0_30px_80px_-30px] shadow-snippet/35", STRONG_BORDER_CLASS)}
    >
      <div aria-hidden className={cn(PANEL_CONTENT_CLASS, "flex flex-col border-t")}>
        <div className="flex h-9 items-center gap-2.5 border-b px-3">
          <span className={cn("size-3.5 rounded-[3px]", BRAND_GRADIENT_CLASS)} />
          <span className="flex h-6 max-w-52 flex-1 items-center justify-between rounded-md border px-2 text-[0.66rem] text-muted-foreground/70">
            Search your stash
            <kbd className="rounded border px-1 font-mono text-[0.58rem]">⌘K</kbd>
          </span>
        </div>

        <div className="flex min-h-0 flex-1">
          <ul className="w-[5.6rem] shrink-0 border-r px-1.5 py-2 text-[0.68rem] text-muted-foreground sm:w-[6.6rem]">
            {SYSTEM_TYPE_SLUGS.map((slug, index) => (
              <li
                key={slug}
                className={cn("flex items-center gap-2 rounded-[5px] px-1.5 py-1", index === 0 && cn(RAISED_SURFACE_CLASS, "text-foreground"))}
              >
                <i className={cn("size-[0.45rem] rounded-[2px]", ITEM_TYPE_META[slug].bgClass)} />
                {ITEM_TYPE_META[slug].label}
              </li>
            ))}
          </ul>

          <div className="grid min-w-0 flex-1 grid-cols-2 content-start gap-2 p-2.5">
            {PREVIEW_CARDS.map(({ title, tag, type }) => (
              <div key={title} className={cn("relative flex min-w-0 flex-col gap-1 overflow-hidden rounded-md border px-2.5 pt-2.5 pb-2.5", RAISED_SURFACE_CLASS)}>
                <span className={cn("absolute inset-x-0 top-0 h-[3px]", ITEM_TYPE_META[type].bgClass)} />
                <b className="truncate text-[0.7rem] leading-snug font-medium">{title}</b>
                <span className={cn("font-mono text-[0.6rem] leading-none", ITEM_TYPE_META[type].textClass)}>{tag}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </HeroPanel>
  );
}
