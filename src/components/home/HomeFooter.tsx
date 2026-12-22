import Link from "next/link";
import { cacheLife } from "next/cache";
import { FOOTER_COLUMNS } from "@/lib/constants/home";
import { cn } from "@/lib/utils";
import { HOME_CONTAINER_CLASS, HOME_SECTION_GAP_CLASS } from "./home-classes";
import { Logo } from "./Logo";

export function HomeFooter() {
  return (
    <footer className={cn(HOME_CONTAINER_CLASS, HOME_SECTION_GAP_CLASS, "border-t pt-12 pb-8")}>
      <div className="flex flex-wrap justify-between gap-10">
        <div>
          <Logo />
          <p className="mt-3 text-[0.88rem] text-muted-foreground">One searchable home for developer knowledge.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-[clamp(2rem,6vw,5rem)]">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title} className="grid content-start gap-2 text-[0.88rem]">
              <h2 className="mb-1 font-mono text-xs font-medium text-muted-foreground/70 lowercase">{column.title}</h2>
              {column.links.map((link) => {
                const className = "text-muted-foreground transition-colors hover:text-foreground";
                return link.href.startsWith("#") ? (
                  <a key={link.label} href={link.href} className={className}>
                    {link.label}
                  </a>
                ) : (
                  <Link key={link.label} href={link.href} className={className}>
                    {link.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>
      <p className="mt-12 font-mono text-xs text-muted-foreground/70">
        © <CopyrightYear /> Stackyard. All rights reserved.
      </p>
    </footer>
  );
}

// Cached for a day, so the page stays prerendered and the year still rolls over
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
