import type { ReactNode } from "react";

interface FavoritesSectionProps {
  id: string;
  title: string;
  count: number;
  // Shown under the heading when the list hit FAVORITES_LIMIT
  note?: string;
  emptyMessage: string;
  children: ReactNode;
}

// A labelled block of the favorites page: a small mono heading with the count, then the rows
export function FavoritesSection({ id, title, count, note, emptyMessage, children }: FavoritesSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1.5">
      <h2
        id={headingId}
        className="flex items-baseline gap-2 px-3 text-xs font-medium tracking-wider text-muted-foreground uppercase"
      >
        {title}
        <span className="tabular-nums">{count}</span>
      </h2>
      {note && <p className="px-3 text-xs text-muted-foreground">{note}</p>}
      {count === 0 ? (
        <p className="border-y border-border px-3 py-2 text-xs text-muted-foreground">{emptyMessage}</p>
      ) : (
        <ul className="divide-y divide-border/60 border-y border-border">{children}</ul>
      )}
    </section>
  );
}
