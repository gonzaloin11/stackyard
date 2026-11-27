import { Clock, FolderOpen, Pin } from "lucide-react";
import { CollectionCard } from "@/components/dashboard/CollectionCard";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ItemList } from "@/components/dashboard/ItemList";
import { StatsCards } from "@/components/dashboard/StatsCards";
import {
  getDashboardStats,
  getPinnedItems,
  getRecentCollections,
  getRecentItems,
} from "@/lib/dashboard";

export default function DashboardPage() {
  const recentCollections = getRecentCollections();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <h1 className="sr-only">Dashboard</h1>

      <StatsCards stats={getDashboardStats()} />

      <DashboardSection title="Recent collections" icon={FolderOpen}>
        {recentCollections.length === 0 ? (
          <EmptyState message="No collections yet." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recentCollections.map((collection) => (
              <CollectionCard key={collection.id} collection={collection} />
            ))}
          </div>
        )}
      </DashboardSection>

      <DashboardSection title="Pinned" icon={Pin}>
        <ItemList items={getPinnedItems()} emptyMessage="Pin an item to keep it here." />
      </DashboardSection>

      <DashboardSection title="Recently used" icon={Clock}>
        <ItemList items={getRecentItems()} emptyMessage="Items you open or copy show up here." />
      </DashboardSection>
    </div>
  );
}
