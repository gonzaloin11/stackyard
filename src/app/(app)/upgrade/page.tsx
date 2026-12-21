import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireSession } from "@/components/auth/RequireSession";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { UpgradeContent } from "@/components/upgrade/UpgradeContent";

export const metadata: Metadata = { title: "Upgrade to Pro · DevStash" };

// searchParams is passed down, not awaited here: the canceled-checkout notice reads it inside the <Suspense>
export default function UpgradePage({ searchParams }: PageProps<"/upgrade">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold">Upgrade to Pro</h1>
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
            className="mx-auto mt-[4.25rem] grid w-full max-w-[52rem] gap-5 md:grid-cols-2"
            cardClassName="h-[28rem] rounded-xl"
          />
        }
      >
        <UpgradeContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
