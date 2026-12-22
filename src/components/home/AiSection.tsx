import { Badge } from "@/components/ui/badge";
import { AI_CAPABILITIES } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { EditorMockup } from "./EditorMockup";
import { HomeSection } from "./HomeSection";
import { SECTION_TITLE_CLASS } from "./home-classes";
import { Reveal } from "./Reveal";

export function AiSection() {
  return (
    <HomeSection
      titleId="ai-title"
      className="grid grid-cols-[minmax(0,1fr)] items-center gap-[clamp(2rem,5vw,4.5rem)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
    >
      <Reveal>
        <Badge variant="outline" className="mb-4 border-snippet/50 bg-snippet/12 font-mono text-blue-300">
          Pro feature
        </Badge>
        <h2 id="ai-title" className={SECTION_TITLE_CLASS}>
          Let AI do the filing
        </h2>
        <p className="mt-4 max-w-lg text-muted-foreground">
          Stackyard reads what you save and suggests how to organize it. Nothing changes until you accept it.
        </p>
        <ul className="mt-7 grid gap-3">
          {AI_CAPABILITIES.map((capability) => (
            <li
              key={capability}
              className={cn(
                "flex items-baseline gap-3",
                // A drawn check mark in the brand blue
                "before:h-2 before:w-3.5 before:shrink-0 before:-translate-y-0.5 before:-rotate-45 before:border-b-2 before:border-l-2 before:border-snippet before:content-['']"
              )}
            >
              {capability}
            </li>
          ))}
        </ul>
      </Reveal>
      <EditorMockup />
    </HomeSection>
  );
}
