import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { MockUser } from "@/lib/mock-data";

interface SidebarUserProps {
  user: MockUser;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function SidebarUser({ user }: SidebarUserProps) {
  return (
    <div className="flex items-center gap-2 group-data-[collapsible=icon]:justify-center">
      <Avatar>
        {user.image && <AvatarImage src={user.image} alt="" />}
        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 text-sm leading-tight group-data-[collapsible=icon]:hidden">
        <span className="truncate font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">{user.email}</span>
      </div>
    </div>
  );
}
