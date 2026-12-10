import { FolderOpen, Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ITEM_TYPE_META, SYSTEM_TYPE_SLUGS, type SystemTypeSlug } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

interface ProfileStatsProps {
  items: number;
  collections: number;
  typeCounts: Record<SystemTypeSlug, number>;
}

export function ProfileStats({ items, collections, typeCounts }: ProfileStatsProps) {
  const totals = [
    { label: "Items", value: items, icon: Layers },
    { label: "Collections", value: collections, icon: FolderOpen },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Usage</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        <dl className="grid grid-cols-2 gap-4">
          {totals.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-lg border border-border p-3">
              <dt className="flex items-center justify-between text-sm text-muted-foreground">
                {label}
                <Icon aria-hidden className="size-4" />
              </dt>
              <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <dl aria-label="Items by type" className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {SYSTEM_TYPE_SLUGS.map((slug) => {
            const { label, icon: Icon, textClass } = ITEM_TYPE_META[slug];
            return (
              <div key={slug} className="flex items-center justify-between gap-3 text-sm">
                <dt className="flex items-center gap-2">
                  <Icon aria-hidden className={cn("size-4", textClass)} />
                  {label}
                </dt>
                <dd className="font-medium tabular-nums">{typeCounts[slug]}</dd>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
}
