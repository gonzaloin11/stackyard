"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

// The sidebar's link to /favorites, shown in the collapsed icon rail too
export function SidebarFavoritesLink() {
  const isActive = usePathname() === "/favorites";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip="Favorites"
          isActive={isActive}
          render={<Link href="/favorites" aria-current={isActive ? "page" : undefined} />}
        >
          <Star />
          <span>Favorites</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
