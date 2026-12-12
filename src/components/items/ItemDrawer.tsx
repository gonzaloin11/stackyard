import { File } from "lucide-react";
import type { ReactNode } from "react";
import { ItemDrawerActions } from "@/components/items/ItemDrawerActions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { mediumDateFormat } from "@/lib/date-format";
import type { ItemDetail, ItemSummary } from "@/lib/db/items";
import type { ItemDetailState } from "@/lib/fetch-item-detail";
import { safeExternalUrl } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

interface ItemDrawerProps {
  // Card data, shown at once while the detail loads
  summary: ItemSummary;
  detail: ItemDetailState;
  onRetry: () => void;
}

export function ItemDrawer({ summary, detail, onRetry }: ItemDrawerProps) {
  const item = detail.status === "loaded" ? detail.item : null;
  const view = item ?? summary;
  // Custom types have no icon or color yet: they fall back to a neutral look
  const meta = view.type ? ITEM_TYPE_META[view.type] : undefined;
  const Icon = meta?.icon ?? File;

  return (
    <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
      <SheetHeader className="gap-2 border-b border-border p-6 pr-12">
        <p className={cn("flex items-center gap-1.5 text-xs font-medium", meta?.textClass ?? "text-muted-foreground")}>
          <Icon aria-hidden className="size-3.5" />
          {meta?.singularLabel ?? "Item"}
        </p>
        <SheetTitle className="text-xl font-semibold break-words">{view.title}</SheetTitle>
        {view.description && <SheetDescription>{view.description}</SheetDescription>}
      </SheetHeader>

      <div className="flex-1 space-y-6 overflow-y-auto p-6">
        {detail.status === "loading" && <ItemDetailSkeleton />}
        {detail.status === "error" && <ItemDetailError message={detail.message} onRetry={onRetry} />}
        {item && <ItemDetailBody item={item} />}
      </div>

      <ItemDrawerActions key={summary.id} item={item} />
    </SheetContent>
  );
}

function ItemDetailBody({ item }: { item: ItemDetail }) {
  return (
    <>
      <DrawerSection
        title="Content"
        aside={item.language && <Badge variant="outline">{item.language}</Badge>}
      >
        <ItemContent item={item} />
      </DrawerSection>

      <dl className="grid grid-cols-2 gap-3">
        <DateCard label="Last used" date={item.lastUsedAt} />
        <DateCard label="Updated" date={item.updatedAt} />
      </dl>

      <DrawerSection title="Collections">
        <BadgeList names={item.collections.map((collection) => collection.name)} empty="Not in any collection." />
      </DrawerSection>

      <DrawerSection title="Tags">
        <BadgeList names={item.tags} empty="No tags." />
      </DrawerSection>
    </>
  );
}

// Plain text only: React escapes it, so user content never renders as HTML
function ItemContent({ item }: { item: ItemDetail }) {
  const boxClass = "rounded-lg border border-border bg-muted/40 p-4";

  if (item.content) {
    return (
      <pre className={cn(boxClass, "max-h-96 overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap break-words")}>
        {item.content}
      </pre>
    );
  }

  if (item.url) {
    const href = safeExternalUrl(item.url);
    return (
      <p className={cn(boxClass, "text-sm break-all")}>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-link underline-offset-4 hover:underline">
            {item.url}
          </a>
        ) : (
          item.url
        )}
      </p>
    );
  }

  if (item.fileName) {
    return (
      <p className={cn(boxClass, "flex items-center gap-2 text-sm")}>
        <File aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{item.fileName}</span>
      </p>
    );
  }

  return <p className="text-sm text-muted-foreground">No content.</p>;
}

interface DrawerSectionProps {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}

function DrawerSection({ title, aside, children }: DrawerSectionProps) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function DateCard({ label, date }: { label: string; date: Date | null }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium tabular-nums">
        {date ? <time dateTime={date.toISOString()}>{mediumDateFormat.format(date)}</time> : "Never"}
      </dd>
    </div>
  );
}

function BadgeList({ names, empty }: { names: string[]; empty: string }) {
  if (names.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {names.map((name) => (
        <li key={name}>
          <Badge variant="outline">{name}</Badge>
        </li>
      ))}
    </ul>
  );
}

function ItemDetailSkeleton() {
  return (
    <div aria-hidden className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-5 w-40" />
      </div>
    </div>
  );
}

function ItemDetailError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-border p-4 text-sm">
      <p>{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
