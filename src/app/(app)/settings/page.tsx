import type { Metadata } from "next";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageTitle } from "@/components/layout/PageTitle";
import { SettingsContent } from "@/components/settings/SettingsContent";

export const metadata: Metadata = { title: "Settings · Stackyard" };

// searchParams is passed down, not awaited here: the Billing card reads it inside the <Suspense>
export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <PageContainer className="*:max-w-3xl">
      <PageTitle>Settings</PageTitle>

      <Suspense
        fallback={
          <CardGridSkeleton
            count={4}
            className="flex flex-col gap-6"
            cardClassName="h-40 rounded-xl"
          />
        }
      >
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
