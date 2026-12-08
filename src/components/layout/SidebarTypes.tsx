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

export async function SidebarTypes() {
  const types = await getSystemItemTypes();

  return (
    <SidebarMenu>
      {types.map(({ id, name }) => {
        const { label, icon: Icon, textClass, route, proOnly } = ITEM_TYPE_META[name];
        return (
          <SidebarMenuItem key={id}>
            <SidebarMenuButton tooltip={label} render={<Link href={route} />}>
              <Icon className={textClass} />
              <span>{label}</span>
            </SidebarMenuButton>
            {proOnly && (
              <SidebarMenuBadge>
                <Badge
                  variant="outline"
                  className="h-4 px-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground"
                >
                  PRO
                </Badge>
              </SidebarMenuBadge>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
