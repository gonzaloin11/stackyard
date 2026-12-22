import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { mediumDateFormat } from "@/lib/date-format";

// Building blocks shared by the drawer's view and edit modes

interface DrawerSectionProps {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}

export function DrawerSection({ title, aside, children }: DrawerSectionProps) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function DateCard({ label, date }: { label: string; date: Date | null }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium tabular-nums">
        {date ? <time dateTime={date.toISOString()}>{mediumDateFormat.format(date)}</time> : "Never"}
      </dd>
    </div>
  );
}

export function BadgeList({ names, empty }: { names: string[]; empty: string }) {
  if (names.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {names.map((name) => (
        <li key={name}>
          <Badge variant="outline" className="h-6 px-2.5 text-[13px]">
            {name}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
