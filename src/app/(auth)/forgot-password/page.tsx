import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { CardHeading } from "@/components/shared/CardHeading";
import { Card, CardContent, CardFooter } from "@/components/ui/card";

export const metadata: Metadata = { title: "Forgot password · Stackyard" };

export default function ForgotPasswordPage() {
  return (
    <Card>
      <CardHeading
        title="Forgot your password?"
        description="Enter your email and we'll send you a link to choose a new one."
        as="h1"
      />
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Remembered it?&nbsp;
        <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
