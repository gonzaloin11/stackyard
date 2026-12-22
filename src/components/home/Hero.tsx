import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { HERO_PROOF_POINTS, REGISTER_HREF } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { BRAND_GRADIENT_CLASS, HOME_CONTAINER_CLASS, LARGE_BUTTON_CLASS, STRONG_BORDER_CLASS, SURFACE_CLASS } from "./home-classes";
import { ChaosPanel } from "./ChaosPanel";
import { DashboardPreview } from "./DashboardPreview";
import { Eyebrow } from "./Eyebrow";
import { Reveal } from "./Reveal";

// Headline, calls to action and the chaos-to-order picture. The text isn't revealed on scroll,
// so the headline paints at once.
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className={cn(HOME_CONTAINER_CLASS, "pt-28 md:pt-34")}>
      <div className="max-w-5xl">
        <Eyebrow>For developers who keep losing things</Eyebrow>
        <h1
          id="hero-title"
          className="text-[clamp(2.6rem,1.2rem+5.4vw,5.6rem)] leading-none font-bold tracking-[-0.045em] text-balance"
        >
          Stop Losing Your{" "}
          <span className={cn("inline-block bg-clip-text pb-[0.08em] text-transparent", BRAND_GRADIENT_CLASS)}>
            Developer Knowledge
          </span>
        </h1>
        <p className="mt-6 max-w-[38rem] text-[clamp(1.02rem,0.95rem+0.3vw,1.15rem)] text-muted-foreground">
          Snippets in Gists, prompts in old chats, commands in your shell history, links in 47 open tabs. Stackyard
          keeps all of it in one place you can search in a keystroke.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={REGISTER_HREF} className={cn(buttonVariants({ size: "lg" }), LARGE_BUTTON_CLASS)}>
            Start your stash free
          </Link>
          <a href="#features" className={cn(buttonVariants({ variant: "outline", size: "lg" }), LARGE_BUTTON_CLASS)}>
            See what it stores
          </a>
        </div>
        <ul aria-label="At a glance" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs text-muted-foreground">
          {HERO_PROOF_POINTS.map((point) => (
            <li
              key={point}
              className={cn(
                "flex items-baseline gap-2",
                // The same drawn check mark as the AI section's list, smaller
                "before:h-1.5 before:w-2.5 before:shrink-0 before:-translate-y-0.5 before:-rotate-45 before:border-b-2 before:border-l-2 before:border-snippet before:content-['']"
              )}
            >
              {point}
            </li>
          ))}
        </ul>
      </div>

      <Reveal className="mt-[clamp(3rem,6vw,4.5rem)] grid grid-cols-1 items-center justify-items-center gap-[clamp(0.75rem,2vw,1.75rem)] md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <ChaosPanel />
        <span
          aria-hidden
          className={cn(
            "grid size-13 rotate-90 place-items-center rounded-full border animate-arrow-pulse motion-reduce:animate-none md:rotate-0",
            SURFACE_CLASS,
            STRONG_BORDER_CLASS
          )}
        >
          <ArrowRight strokeWidth={3} className="size-6 animate-arrow-nudge motion-reduce:animate-none" />
        </span>
        <DashboardPreview />
      </Reveal>
    </section>
  );
}
