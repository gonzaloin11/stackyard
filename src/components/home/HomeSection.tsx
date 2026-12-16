import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { HOME_CONTAINER_CLASS, HOME_SECTION_GAP_CLASS, SECTION_TITLE_CLASS } from "./home-classes";
import { Eyebrow } from "./Eyebrow";
import { Reveal } from "./Reveal";

interface HomeSectionProps {
  id?: string;
  // id of the section's heading, for aria-labelledby
  titleId: string;
  className?: string;
  children: ReactNode;
}

// A homepage section below the hero, in the shared container, labelled by its heading
export function HomeSection({ id, titleId, className, children }: HomeSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={cn(HOME_CONTAINER_CLASS, HOME_SECTION_GAP_CLASS, "scroll-mt-20", className)}
    >
      {children}
    </section>
  );
}

interface SectionHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  titleId: string;
  lede?: ReactNode;
  isCentered?: boolean;
  className?: string;
  children?: ReactNode;
}

// Eyebrow, heading and lede at the top of a section, revealed on scroll
export function SectionHeader({ eyebrow, title, titleId, lede, isCentered = false, className, children }: SectionHeaderProps) {
  return (
    <Reveal className={cn("mb-11 max-w-2xl", isCentered && "mx-auto text-center", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={titleId} className={SECTION_TITLE_CLASS}>
        {title}
      </h2>
      {lede && <p className={cn("mt-4 max-w-lg text-muted-foreground", isCentered && "mx-auto")}>{lede}</p>}
      {children}
    </Reveal>
  );
}
