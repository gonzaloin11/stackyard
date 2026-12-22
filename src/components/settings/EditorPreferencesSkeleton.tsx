import { ROW_CLASS } from "@/components/settings/preference-row";
import { Skeleton } from "@/components/ui/skeleton";

// Same rows and heights as the form, so the card doesn't jump when the settings arrive
export function EditorPreferencesSkeleton() {
  return (
    <div className="divide-y divide-border" aria-busy="true">
      <span className="sr-only">Loading editor preferences</span>
      {["font", "tab", "theme"].map((row) => (
        <div key={row} className={ROW_CLASS}>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-36" />
        </div>
      ))}
      {["wrap", "minimap"].map((row) => (
        <div key={row} className={ROW_CLASS}>
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-[18.4px] w-8 rounded-full" />
        </div>
      ))}
    </div>
  );
}
