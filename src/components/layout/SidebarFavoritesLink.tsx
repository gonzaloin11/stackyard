import { Star } from "lucide-react";
import { SidebarNavLink } from "@/components/layout/SidebarNavLink";
import { SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";

// The sidebar's link to /favorites, shown in the collapsed icon rail too
export function SidebarFavoritesLink() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarNavLink href="/favorites" tooltip="Favorites">
          <Star />
          <span>Favorites</span>
        </SidebarNavLink>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
