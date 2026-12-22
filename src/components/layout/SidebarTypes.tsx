import { PRO_BADGE_CLASS } from "@/components/billing/pro-badge";
import { SidebarNavLink } from "@/components/layout/SidebarNavLink";
import { Badge } from "@/components/ui/badge";
import { SidebarMenu, SidebarMenuBadge, SidebarMenuItem } from "@/components/ui/sidebar";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { getSystemItemTypes } from "@/lib/db/item-types";
import { getItemCountsByType } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";
import { cn } from "@/lib/utils";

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
            <SidebarNavLink
              href={route}
              tooltip={label}
              className="group-has-data-[sidebar=menu-badge]/menu-item:pr-8"
            >
              <Icon className={textClass} />
              <span>{label}</span>
              {proOnly && (
                <Badge
                  variant="outline"
                  className={cn(PRO_BADGE_CLASS, "shrink-0 group-data-[collapsible=icon]:hidden")}
                >
                  PRO
                </Badge>
              )}
            </SidebarNavLink>
            <SidebarMenuBadge className="font-normal text-muted-foreground">
              {counts[name]}
            </SidebarMenuBadge>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
