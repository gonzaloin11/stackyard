import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageTitle } from "@/components/layout/PageTitle";
import { UpgradeContent } from "@/components/upgrade/UpgradeContent";

export const metadata: Metadata = { title: "Upgrade to Pro · Stackyard" };

// searchParams is passed down, not awaited here: the canceled-checkout notice reads it inside the <Suspense>
export default function UpgradePage({ searchParams }: PageProps<"/upgrade">) {
  return (
    <PageContainer className="*:max-w-[52rem]">
      <div className="space-y-2">
        <PageTitle>Upgrade to Pro</PageTitle>
        <p className="text-sm text-muted-foreground">
          Unlimited items and collections, file and image uploads, and every Pro feature as it ships.
        </p>
      </div>

      <Suspense fallback={null}>
        <RequireSession callbackUrl="/upgrade" />
      </Suspense>

      <Suspense
        fallback={
          <CardGridSkeleton
            count={2}
            className="mt-[4.25rem] grid w-full gap-5 md:grid-cols-2"
            cardClassName="h-[28rem] rounded-xl"
          />
        }
      >
        <UpgradeContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
