import { Suspense } from "react";
import { Clock, FolderOpen, Pin } from "lucide-react";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { ItemList } from "@/components/dashboard/ItemList";
import { RecentCollections } from "@/components/dashboard/RecentCollections";
import { StatsOverview } from "@/components/dashboard/StatsOverview";
import { getPinnedItems, getRecentItems } from "@/lib/dashboard";

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <h1 className="sr-only">Dashboard</h1>

      {/* Database reads stream in at request time; the rest ships in the static shell */}
      <Suspense
        fallback={
          <CardGridSkeleton
            count={4}
            className="grid grid-cols-2 gap-4 lg:grid-cols-4"
            cardClassName="h-22 rounded-xl"
          />
        }
      >
        <StatsOverview />
      </Suspense>

      <DashboardSection title="Recent collections" icon={FolderOpen}>
        <Suspense
          fallback={
            <CardGridSkeleton
              count={6}
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              cardClassName="h-32 rounded-xl"
            />
          }
        >
          <RecentCollections />
        </Suspense>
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
