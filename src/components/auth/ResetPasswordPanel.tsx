import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { CardHeading } from "@/components/shared/CardHeading";
import { buttonVariants } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { checkPasswordResetToken, type ResetTokenStatus } from "@/lib/password-reset";
import type { SearchParams } from "@/types/routing";

interface ResetPasswordPanelProps {
  searchParams: SearchParams;
}

interface PanelCopy {
  title: string;
  description: string;
}

const COPY: Record<ResetTokenStatus, PanelCopy> = {
  valid: {
    title: "Choose a new password",
    description: "Use at least 8 characters. You'll sign in with it next.",
  },
  expired: {
    title: "Link expired",
    description: "Reset links work for 1 hour. Request a new one below.",
  },
  invalid: {
    title: "Link not valid",
    description: "This reset link is invalid or was already used. Request a new one below.",
  },
};

// Reads the query string and the database, so it renders at request time inside the page's <Suspense>
export async function ResetPasswordPanel({ searchParams }: ResetPasswordPanelProps) {
  const { token } = await searchParams;
  const status = await checkPasswordResetToken(token);
  const copy = COPY[status];

  return (
    <>
      <CardHeading title={copy.title} description={copy.description} as="h1" />
      <CardContent>
        {status === "valid" && typeof token === "string" ? (
          <ResetPasswordForm token={token} />
        ) : (
          <Link href="/forgot-password" className={buttonVariants({ className: "w-full" })}>
            Request a new link
          </Link>
        )}
      </CardContent>
    </>
  );
}
