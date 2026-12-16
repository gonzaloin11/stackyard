import { FEATURES } from "@/lib/constants/home";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import { HomeSection, SectionHeader } from "./HomeSection";
import { Reveal } from "./Reveal";

export function Features() {
  return (
    <HomeSection id="features" titleId="features-title">
      <SectionHeader eyebrow="What goes in your stash" title="Every kind of thing you look up twice" titleId="features-title" />
      {/* One reveal for the whole grid: the 1 px lines are its background, which must not show
          through cards that are still hidden */}
      <Reveal className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ title, description, icon: Icon, type }) => {
          const meta = ITEM_TYPE_META[type];
          return (
            <article
              key={title}
              className="group relative bg-background px-6 pt-7 pb-8 transition-colors duration-200 hover:bg-neutral-900"
            >
              {/* Type color bar that grows across the card on hover */}
              <span
                aria-hidden
                className={cn(
                  "absolute top-0 left-0 h-0.5 w-full origin-left scale-x-[0.12] transition-transform duration-300 ease-out-expo group-hover:scale-x-100 motion-reduce:transition-none",
                  meta.bgClass
                )}
              />
              <Icon aria-hidden strokeWidth={1.7} className={cn("size-6", meta.textClass)} />
              <h3 className="mt-4 mb-2 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="text-[0.93rem] text-muted-foreground">{description}</p>
            </article>
          );
        })}
      </Reveal>
    </HomeSection>
  );
}
