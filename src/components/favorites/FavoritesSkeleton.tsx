import { Skeleton } from "@/components/ui/skeleton";

const SECTION_ROWS = [5, 3];

// Stands in for the two favorites sections while they load
export function FavoritesSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-8">
      {SECTION_ROWS.map((rows, section) => (
        <div key={section} className="flex flex-col gap-1.5">
          <Skeleton className="mx-3 h-4 w-24" />
          <div className="flex flex-col gap-px border-y border-border py-1">
            {Array.from({ length: rows }, (_, row) => (
              <Skeleton key={row} className="h-7 rounded-sm" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
