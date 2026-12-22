import type { Metadata } from "next";
import Link from "next/link";
import { GitHubSignInForm } from "@/components/auth/GitHubSignInForm";
import { OrDivider } from "@/components/auth/OrDivider";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { CardHeading } from "@/components/shared/CardHeading";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { DEFAULT_SIGN_IN_REDIRECT } from "@/lib/auth-redirect";

export const metadata: Metadata = { title: "Register · Stackyard" };

export default function RegisterPage() {
  return (
    <Card>
      <CardHeading title="Create an account" description="Keep your snippets, prompts and commands in one place." as="h1" />
      <CardContent className="grid gap-4">
        <RegisterForm />
        <OrDivider />
        <GitHubSignInForm callbackUrl={DEFAULT_SIGN_IN_REDIRECT} label="Sign up with GitHub" />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Already have an account?&nbsp;
        <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
