import type { Metadata } from "next";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { ProfileContent } from "@/components/profile/ProfileContent";

export const metadata: Metadata = { title: "Profile · DevStash" };

export default function ProfilePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Profile</h1>

      <Suspense
        fallback={
          <CardGridSkeleton
            count={2}
            className="flex flex-col gap-6"
            cardClassName="h-40 rounded-xl"
          />
        }
      >
        <ProfileContent />
      </Suspense>
    </div>
  );
}
