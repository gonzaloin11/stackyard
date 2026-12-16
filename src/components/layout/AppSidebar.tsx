import { Suspense } from "react";
import { SidebarCollections } from "@/components/layout/SidebarCollections";
import { SidebarFavoritesLink } from "@/components/layout/SidebarFavoritesLink";
import { SidebarLinkCloser } from "@/components/layout/SidebarLinkCloser";
import { SidebarListSkeleton } from "@/components/layout/SidebarListSkeleton";
import { SidebarTypes } from "@/components/layout/SidebarTypes";
import { SidebarUser } from "@/components/layout/SidebarUser";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { SYSTEM_TYPE_SLUGS } from "@/lib/constants/item-types";

const COLLECTIONS_SKELETON_ROWS = 5;

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" className="top-14 h-[calc(100svh-3.5rem)]">
      <SidebarLinkCloser>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarFavoritesLink />
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Types</SidebarGroupLabel>
            <SidebarGroupContent>
              {/* Database reads stream in at request time; the sidebar frame ships in the static shell */}
              <Suspense fallback={<SidebarListSkeleton count={SYSTEM_TYPE_SLUGS.length} />}>
                <SidebarTypes />
              </Suspense>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator className="group-data-[collapsible=icon]:hidden" />

          <Suspense
            fallback={
              <SidebarListSkeleton
                count={COLLECTIONS_SKELETON_ROWS}
                className="p-2 group-data-[collapsible=icon]:hidden"
              />
            }
          >
            <SidebarCollections />
          </Suspense>
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border">
          <Suspense fallback={<SidebarListSkeleton count={1} className="py-2" />}>
            <SidebarUser />
          </Suspense>
        </SidebarFooter>
      </SidebarLinkCloser>
    </Sidebar>
  );
}
