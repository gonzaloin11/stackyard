import Link from "next/link";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { ITEM_TYPE_META } from "@/lib/constants/item-types";
import { getSystemItemTypes } from "@/lib/db/item-types";

export async function SidebarTypes() {
  const types = await getSystemItemTypes();

  return (
    <SidebarMenu>
      {types.map(({ id, name }) => {
        const { label, icon: Icon, textClass, route } = ITEM_TYPE_META[name];
        return (
          <SidebarMenuItem key={id}>
            <SidebarMenuButton tooltip={label} render={<Link href={route} />}>
              <Icon className={textClass} />
              <span>{label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
