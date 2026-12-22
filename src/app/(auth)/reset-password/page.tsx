import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordPanel } from "@/components/auth/ResetPasswordPanel";
import { Card, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// The URL carries the reset token, so never send it to another site in the Referer header
export const metadata: Metadata = { title: "Reset password · Stackyard", referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Card>
      <Suspense fallback={<Skeleton className="mx-4 h-48" />}>
        <ResetPasswordPanel searchParams={searchParams} />
      </Suspense>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Remembered it?&nbsp;
        <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
