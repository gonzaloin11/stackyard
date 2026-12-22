"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SIGN_IN_HREF } from "@/lib/constants/home";
import { cn } from "@/lib/utils";

interface HomeMobileMenuProps {
  // Signed-out visitors below sm reach Sign in from here, since its button is hidden to make room
  showSignIn?: boolean;
}

// Below md the nav's Features and Pricing links are hidden; this menu holds them instead
export function HomeMobileMenu({ showSignIn = false }: HomeMobileMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open menu"
        className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "md:hidden")}
      >
        <Menu aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem render={<Link href="/#features" />}>Features</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/#pricing" />}>Pricing</DropdownMenuItem>
        {showSignIn && (
          <>
            <DropdownMenuSeparator className="sm:hidden" />
            <DropdownMenuItem render={<Link href={SIGN_IN_HREF} />} className="sm:hidden">
              Sign in
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
