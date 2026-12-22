import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { SidebarNavLink } from "@/components/layout/SidebarNavLink";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { ITEM_TYPE_META, type SystemTypeSlug } from "@/lib/constants/item-types";
import {
  getFavoriteCollections,
  getRecentCollections,
  type CollectionLink,
} from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/users";
import { cn } from "@/lib/utils";

const RECENT_COLLECTIONS_LIMIT = 5;

export async function SidebarCollections() {
  const userId = await getCurrentUserId();
  const [favorites, recents] = await Promise.all([
    getFavoriteCollections(userId),
    // The default limit shares the dashboard's cached query
    getRecentCollections(userId).then((collections) => collections.slice(0, RECENT_COLLECTIONS_LIMIT)),
  ]);
  const favoriteIds = new Set(favorites.map(({ id }) => id));

  return (
    <>
      {favorites.length > 0 && (
        <CollectionGroup label="Favorite collections">
          {favorites.map((collection) => (
            <CollectionMenuItem
              key={collection.id}
              collection={collection}
              icon={<Star className="text-muted-foreground" />}
            />
          ))}
        </CollectionGroup>
      )}

      {recents.length > 0 && (
        <CollectionGroup label="Recent">
          {recents.map((collection) => (
            <CollectionMenuItem
              key={collection.id}
              collection={collection}
              icon={<TypeDot className={mainTypeBgClass(collection.types)} />}
              // A favorite listed again here: its Favorite collections row is the current one
              trackActive={!favoriteIds.has(collection.id)}
            />
          ))}
          <SidebarMenuItem>
            <SidebarNavLink href="/collections" size="sm" className="text-muted-foreground">
              View all collections
            </SidebarNavLink>
          </SidebarMenuItem>
        </CollectionGroup>
      )}
    </>
  );
}

// The most-used type colors the dot; empty collections get a neutral one
function mainTypeBgClass(types: SystemTypeSlug[]): string {
  const mainType = types[0];
  return mainType ? ITEM_TYPE_META[mainType].bgClass : "bg-muted-foreground";
}

interface CollectionGroupProps {
  label: string;
  children: ReactNode;
}

function CollectionGroup({ label, children }: CollectionGroupProps) {
  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>{children}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

interface CollectionMenuItemProps {
  collection: CollectionLink;
  icon: ReactNode;
  trackActive?: boolean;
}

function CollectionMenuItem({ collection, icon, trackActive }: CollectionMenuItemProps) {
  return (
    <SidebarMenuItem>
      <SidebarNavLink href={`/collections/${collection.id}`} trackActive={trackActive}>
        {icon}
        <span>{collection.name}</span>
      </SidebarNavLink>
    </SidebarMenuItem>
  );
}

// Sits in the 16px icon slot so names line up with the Favorite collections rows
function TypeDot({ className }: { className: string }) {
  return (
    <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
      <span className={cn("size-2.5 rounded-full", className)} />
    </span>
  );
}
