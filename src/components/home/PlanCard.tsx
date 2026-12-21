import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BRAND_GRADIENT_CLASS, RAISED_SURFACE_CLASS, SURFACE_CLASS } from "./home-classes";

export interface PlanCardProps {
  name: string;
  price: ReactNode;
  features: readonly string[];
  action: ReactNode;
  isFeatured?: boolean;
  // h3 under the homepage's section heading, h2 on /upgrade
  titleAs?: "h2" | "h3";
}

// One plan of the pricing section on the homepage and on /upgrade: name, price, features and a
// call to action. The featured plan gets the blue gradient border and the "Most popular" badge.
export function PlanCard({ name, price, features, action, isFeatured = false, titleAs: Title = "h3" }: PlanCardProps) {
  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-xl",
        isFeatured
          ? // A blue gradient border: the gradient shows through a 1 px gap around the surface
            cn("p-px shadow-[0_30px_80px_-40px] shadow-snippet/45", BRAND_GRADIENT_CLASS)
          : cn("border", SURFACE_CLASS)
      )}
    >
      <div
        className={cn(
          "flex flex-1 flex-col px-7 py-8",
          isFeatured && cn("rounded-[calc(var(--radius-xl)-1px)]", RAISED_SURFACE_CLASS)
        )}
      >
        {isFeatured && (
          <span className="absolute -top-3 right-6 rounded-full bg-foreground px-2.5 py-1 font-mono text-[0.7rem] leading-none text-background">
            Most popular
          </span>
        )}
        <Title className="text-lg leading-none font-semibold">{name}</Title>
        {price}
        <ul className="mb-8 grid gap-2.5 border-t pt-5 text-[0.93rem]">
          {features.map((feature) => (
            <li
              key={feature}
              className={cn(
                "flex items-baseline gap-2.5 before:font-mono before:content-['+']",
                isFeatured ? "before:text-snippet" : "before:text-muted-foreground/70"
              )}
            >
              {feature}
            </li>
          ))}
        </ul>
        {action}
      </div>
    </article>
  );
}
