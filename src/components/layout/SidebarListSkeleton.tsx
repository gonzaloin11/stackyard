import { Skeleton } from "@/components/ui/skeleton";

interface SidebarListSkeletonProps {
  count: number;
  className?: string;
}

// Fixed widths: shadcn's SidebarMenuSkeleton picks a random width, which differs between server and client
export function SidebarListSkeleton({ count, className }: SidebarListSkeletonProps) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex h-8 items-center gap-2 px-2">
          <Skeleton className="size-4 shrink-0 rounded-md" />
          <Skeleton className="h-4 flex-1 group-data-[collapsible=icon]:hidden" />
        </div>
      ))}
    </div>
  );
}
