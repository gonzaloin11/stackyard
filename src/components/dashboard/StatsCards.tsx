import { FolderHeart, FolderOpen, Layers, Star, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { DashboardStats } from "@/lib/dashboard";

interface StatsCardsProps {
  stats: DashboardStats;
}

interface StatDefinition {
  key: keyof DashboardStats;
  label: string;
  icon: LucideIcon;
}

const STATS: StatDefinition[] = [
  { key: "items", label: "Items", icon: Layers },
  { key: "collections", label: "Collections", icon: FolderOpen },
  { key: "favoriteItems", label: "Favorite items", icon: Star },
  { key: "favoriteCollections", label: "Favorite collections", icon: FolderHeart },
];

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {STATS.map(({ key, label, icon: Icon }) => (
        <Card key={key} className="px-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <dt className="text-sm">{label}</dt>
            <Icon aria-hidden className="size-4" />
          </div>
          <dd className="text-3xl font-semibold tabular-nums">{stats[key]}</dd>
        </Card>
      ))}
    </dl>
  );
}
