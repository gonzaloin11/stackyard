"use client";

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarMenuButton } from "@/components/ui/sidebar";

interface SidebarNavLinkProps {
  href: string;
  children: ReactNode;
  tooltip?: string;
  size?: ComponentProps<typeof SidebarMenuButton>["size"];
  className?: string;
  // false for a second link to the same page, so only one link reads as current
  trackActive?: boolean;
}

// A sidebar link that marks itself current when its href is the page shown
export function SidebarNavLink({
  href,
  children,
  tooltip,
  size,
  className,
  trackActive = true,
}: SidebarNavLinkProps) {
  const pathname = usePathname();
  const isActive = trackActive && pathname === href;

  return (
    <SidebarMenuButton
      tooltip={tooltip}
      size={size}
      className={className}
      isActive={isActive}
      render={<Link href={href} aria-current={isActive ? "page" : undefined} />}
    >
      {children}
    </SidebarMenuButton>
  );
}
