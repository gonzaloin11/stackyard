import { buttonVariants } from "@/components/ui/button";
import { AI_DEMO_TAGS } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { RAISED_SURFACE_CLASS, STRONG_BORDER_CLASS, SURFACE_CLASS } from "./home-classes";
import { Reveal } from "./Reveal";

// Each tag arrives 180 ms after the previous one, starting 500 ms after the editor is revealed
const TAG_DELAYS = ["delay-500", "delay-680", "delay-860", "delay-1040", "delay-1220"] as const;

const KEYWORD = "text-purple-400";
const FUNCTION = "text-blue-400";
const TYPE = "text-emerald-400";
const NUMBER = "text-orange-400";

// A code editor showing a snippet and the tags the AI suggested for it. Decorative: the Accept all
// and Dismiss buttons are drawn, not working controls.
export function EditorMockup() {
  return (
    <Reveal>
      <figure
        className={cn(
          "overflow-hidden rounded-xl border bg-[#0d0d0e] shadow-[0_30px_80px_-40px] shadow-snippet/50",
          STRONG_BORDER_CLASS
        )}
      >
        <div aria-hidden className={cn("flex h-10 items-center gap-1.5 border-b px-3.5", SURFACE_CLASS)}>
          <i className="size-2.5 rounded-full bg-red-500" />
          <i className="size-2.5 rounded-full bg-yellow-500" />
          <i className="size-2.5 rounded-full bg-green-500" />
          <span className="ml-2.5 font-mono text-xs text-muted-foreground">use-debounce.ts</span>
        </div>

        <pre className="overflow-x-auto px-5 py-4 font-mono text-[0.8rem] leading-[1.7] text-zinc-300">
          <code>
            <span className={KEYWORD}>export function</span> <span className={FUNCTION}>useDebounce</span>&lt;
            <span className={TYPE}>T</span>&gt;(value: <span className={TYPE}>T</span>, delay ={" "}
            <span className={NUMBER}>300</span>) {"{"}
            {"\n  "}
            <span className={KEYWORD}>const</span> [debounced, setDebounced] = <span className={FUNCTION}>useState</span>(value);
            {"\n\n  "}
            <span className={FUNCTION}>useEffect</span>(() =&gt; {"{"}
            {"\n    "}
            <span className={KEYWORD}>const</span> id = <span className={FUNCTION}>setTimeout</span>(() =&gt;{" "}
            <span className={FUNCTION}>setDebounced</span>(value), delay);
            {"\n    "}
            <span className={KEYWORD}>return</span> () =&gt; <span className={FUNCTION}>clearTimeout</span>(id);
            {"\n  }, [value, delay]);\n\n  "}
            <span className={KEYWORD}>return</span> debounced;
            {"\n}"}
          </code>
        </pre>

        <figcaption className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 border-t px-5 pt-3.5 pb-4", SURFACE_CLASS)}>
          <span className="font-mono text-xs font-medium text-blue-300">✦ AI Generated Tags</span>
          <ul className="flex flex-wrap gap-1.5">
            {AI_DEMO_TAGS.map((tag, index) => (
              <li
                key={tag}
                className={cn(
                  "translate-y-1.5 scale-96 rounded-full border border-dashed border-snippet/55 px-2 py-0.5 font-mono text-xs opacity-0 transition duration-450 ease-out-expo",
                  "group-data-visible/reveal:translate-y-0 group-data-visible/reveal:scale-100 group-data-visible/reveal:opacity-100",
                  "noscript:translate-y-0 noscript:scale-100 noscript:opacity-100 motion-reduce:transition-none",
                  TAG_DELAYS[index]
                )}
              >
                {tag}
              </li>
            ))}
          </ul>
          <span aria-hidden className="flex gap-1.5 md:ml-auto">
            <span className={buttonVariants({ size: "sm" })}>Accept all</span>
            <span className={cn(buttonVariants({ variant: "ghost", size: "sm" }), RAISED_SURFACE_CLASS)}>Dismiss</span>
          </span>
        </figcaption>
      </figure>
    </Reveal>
  );
}
