import type { Metadata } from "next";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { SettingsContent } from "@/components/settings/SettingsContent";

export const metadata: Metadata = { title: "Settings · DevStash" };

// searchParams is passed down, not awaited here: the Billing card reads it inside the <Suspense>
export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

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
    </div>
  );
}
