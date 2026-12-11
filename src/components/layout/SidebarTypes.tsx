import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { getSystemItemTypes } from "@/lib/db/item-types";
import { getItemCountsByType } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";

export async function SidebarTypes() {
  const [types, counts] = await Promise.all([
    getSystemItemTypes(),
    getCurrentUserId().then((userId) => getItemCountsByType(userId)),
  ]);

  return (
    <SidebarMenu>
      {types.map(({ id, name }) => {
        const { label, icon: Icon, textClass, route, proOnly } = ITEM_TYPE_META[name];
        return (
          <SidebarMenuItem key={id}>
            <SidebarMenuButton
              tooltip={label}
              render={<Link href={route} />}
              className="group-has-data-[sidebar=menu-badge]/menu-item:pr-8"
            >
              <Icon className={textClass} />
              <span>{label}</span>
              {proOnly && (
                <Badge
                  variant="outline"
                  className="h-4 shrink-0 px-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground group-data-[collapsible=icon]:hidden"
                >
                  PRO
                </Badge>
              )}
            </SidebarMenuButton>
            <SidebarMenuBadge className="font-normal text-muted-foreground">
              {counts[name]}
            </SidebarMenuBadge>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
