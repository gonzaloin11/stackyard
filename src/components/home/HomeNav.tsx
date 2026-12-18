import { Suspense } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { DASHBOARD_HREF, REGISTER_HREF, SIGN_IN_HREF } from "@/lib/constants/home";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { HOME_CONTAINER_CLASS } from "./home-classes";
import { Logo } from "./Logo";
import { ScrollAwareHeader } from "./ScrollAwareHeader";

export function HomeNav() {
  return (
    <ScrollAwareHeader>
      <div className={cn(HOME_CONTAINER_CLASS, "flex h-16 items-center gap-8")}>
        <Logo />
        <nav aria-label="Main" className="hidden gap-6 text-sm text-muted-foreground md:flex">
          {/* Root-relative, so the links also work from the auth pages, which share this nav */}
          <Link href="/#features" className="transition-colors hover:text-foreground">
            Features
          </Link>
          <Link href="/#pricing" className="transition-colors hover:text-foreground">
            Pricing
          </Link>
        </nav>
        <div className="ml-auto flex gap-2">
          {/* Most visitors are signed out, so their buttons show until the session is known */}
          <Suspense fallback={<SignedOutActions />}>
            <NavActions />
          </Suspense>
        </div>
      </div>
    </ScrollAwareHeader>
  );
}

async function NavActions() {
  const session = await getSession();
  if (!session?.user) return <SignedOutActions />;

  return (
    <Link href={DASHBOARD_HREF} className={buttonVariants()}>
      Open dashboard
    </Link>
  );
}

function SignedOutActions() {
  return (
    <>
      <Link href={SIGN_IN_HREF} className={buttonVariants({ variant: "ghost" })}>
        Sign in
      </Link>
      <Link href={REGISTER_HREF} className={buttonVariants()}>
        Get started
      </Link>
    </>
  );
}
