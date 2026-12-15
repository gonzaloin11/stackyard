import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { pageHref, pageLinks } from "@/lib/pagination";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  // The list's URL without a query; page N links to `${path}?page=N`
  path: string;
}

// Page links under a paginated list: Previous, the numbered pages and Next. Hidden when the list
// fits on one page. Previous and Next stay in place but are disabled at either end.
export function Pagination({ page, totalPages, path }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1">
      <StepLink href={page > 1 ? pageHref(path, page - 1) : null} label="Previous page">
        <ChevronLeft aria-hidden />
        <span className="hidden sm:inline">Previous</span>
      </StepLink>

      <ul className="flex items-center gap-1">
        {pageLinks(page, totalPages).map((link, index) =>
          link === "gap" ? (
            <li key={`gap-${index}`} aria-hidden className="flex size-8 items-center justify-center text-muted-foreground">
              …
            </li>
          ) : (
            <li key={link}>
              <Link
                href={pageHref(path, link)}
                aria-label={`Page ${link}`}
                aria-current={link === page ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: link === page ? "outline" : "ghost", size: "icon" }),
                  "tabular-nums",
                )}
              >
                {link}
              </Link>
            </li>
          ),
        )}
      </ul>

      <StepLink href={page < totalPages ? pageHref(path, page + 1) : null} label="Next page">
        <span className="hidden sm:inline">Next</span>
        <ChevronRight aria-hidden />
      </StepLink>
    </nav>
  );
}

interface StepLinkProps {
  // null at either end of the list, where the step has nowhere to go
  href: string | null;
  label: string;
  children: ReactNode;
}

// Previous or Next. A link can't be disabled, so at either end it renders as greyed-out text
// marked aria-disabled, and keyboard focus skips it.
function StepLink({ href, label, children }: StepLinkProps) {
  const className = buttonVariants({ variant: "ghost" });

  if (!href) {
    return (
      <span role="link" aria-disabled="true" aria-label={label} className={cn(className, "pointer-events-none opacity-50")}>
        {children}
      </span>
    );
  }

  return (
    <Link href={href} aria-label={label} className={className}>
      {children}
    </Link>
  );
}
