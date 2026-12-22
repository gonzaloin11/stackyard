import type { Metadata } from "next";
import { Suspense } from "react";
import { FolderOpen, LayoutDashboard } from "lucide-react";
import { RequireSession } from "@/components/auth/RequireSession";
import { COLLECTION_GRID_CLASS } from "@/components/collections/CollectionGrid";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { DashboardItems } from "@/components/dashboard/DashboardItems";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { RecentCollections } from "@/components/dashboard/RecentCollections";
import { StatsOverview } from "@/components/dashboard/StatsOverview";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageTitle } from "@/components/layout/PageTitle";

export const metadata: Metadata = { title: "Dashboard · Stackyard" };

export default function DashboardPage() {
  return (
    <PageContainer className="gap-8">
      <PageTitle icon={<LayoutDashboard aria-hidden className="size-6 text-muted-foreground" />}>Dashboard</PageTitle>

      <Suspense fallback={null}>
        <RequireSession callbackUrl="/dashboard" />
      </Suspense>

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
            <CardGridSkeleton count={6} className={COLLECTION_GRID_CLASS} cardClassName="h-32 rounded-xl" />
          }
        >
          <RecentCollections />
        </Suspense>
      </DashboardSection>

      <Suspense
        fallback={
          <CardGridSkeleton count={5} className="flex flex-col gap-1" cardClassName="h-14 rounded-xl" />
        }
      >
        <DashboardItems />
      </Suspense>
    </PageContainer>
  );
}
