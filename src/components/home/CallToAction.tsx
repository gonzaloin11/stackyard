import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { REGISTER_HREF } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import {
  BRAND_GRADIENT_CLASS,
  HOME_CONTAINER_CLASS,
  HOME_PADDING_X_CLASS,
  HOME_SECTION_GAP_CLASS,
  LARGE_BUTTON_CLASS,
  SECTION_TITLE_CLASS,
  SURFACE_CLASS,
} from "./home-classes";
import { Reveal } from "./Reveal";

export function CallToAction() {
  return (
    <section aria-labelledby="cta-title" className={cn(HOME_CONTAINER_CLASS, HOME_SECTION_GAP_CLASS)}>
      <Reveal
        className={cn(
          "relative overflow-hidden rounded-[18px] border py-[clamp(3rem,7vw,5.5rem)] text-center",
          HOME_PADDING_X_CLASS,
          SURFACE_CLASS
        )}
      >
        <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", BRAND_GRADIENT_CLASS)} />
        <h2 id="cta-title" className={cn(SECTION_TITLE_CLASS, "mx-auto max-w-[18ch] leading-none")}>
          Ready to Organize Your Knowledge?
        </h2>
        <p className="mt-4 mb-8 text-muted-foreground">Move your first ten snippets in tonight. Search for them tomorrow.</p>
        <Link href={REGISTER_HREF} className={cn(buttonVariants({ size: "lg" }), LARGE_BUTTON_CLASS)}>
          Create your stash
        </Link>
      </Reveal>
    </section>
  );
}
