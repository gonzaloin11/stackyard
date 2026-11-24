import Link from "next/link";
import { Folder, Star, type LucideIcon } from "lucide-react";
import { SidebarUser } from "@/components/layout/SidebarUser";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { ITEM_TYPE_META, isSystemTypeSlug } from "@/lib/constants/item-types";
import {
  collections,
  currentUser,
  itemTypes,
  type MockCollection,
} from "@/lib/mock-data";

const RECENT_COLLECTIONS_LIMIT = 5;

const typeLinks = itemTypes.flatMap((type) =>
  isSystemTypeSlug(type.name) ? [{ id: type.id, ...ITEM_TYPE_META[type.name] }] : []
);

const favoriteCollections = collections.filter((c) => c.isFavorite);

const recentCollections = [...collections]
  .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  .slice(0, RECENT_COLLECTIONS_LIMIT);

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" className="top-14 h-[calc(100svh-3.5rem)]">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Types</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {typeLinks.map(({ id, label, icon: Icon, textClass, route }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton tooltip={label} render={<Link href={route} />}>
                    <Icon className={textClass} />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="group-data-[collapsible=icon]:hidden" />

        <CollectionGroup label="Favorites" icon={Star} collections={favoriteCollections} />
        <CollectionGroup label="Recent" icon={Folder} collections={recentCollections} />
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarUser user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  );
}

interface CollectionGroupProps {
  label: string;
  icon: LucideIcon;
  collections: MockCollection[];
}

function CollectionGroup({ label, icon: Icon, collections }: CollectionGroupProps) {
  if (collections.length === 0) return null;

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {collections.map((collection) => (
            <SidebarMenuItem key={collection.id}>
              <SidebarMenuButton render={<Link href={`/collections/${collection.id}`} />}>
                <Icon className="text-muted-foreground" />
                <span>{collection.name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
