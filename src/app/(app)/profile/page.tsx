import type { Metadata } from "next";
import { Suspense } from "react";
import { CardGridSkeleton } from "@/components/dashboard/CardGridSkeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageTitle } from "@/components/layout/PageTitle";
import { ProfileContent } from "@/components/profile/ProfileContent";

export const metadata: Metadata = { title: "Profile · Stackyard" };

export default function ProfilePage() {
  return (
    <PageContainer className="*:max-w-3xl">
      <PageTitle>Profile</PageTitle>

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
    </PageContainer>
  );
}
