import { Clock, Pin } from "lucide-react";
import { DashboardSection } from "@/components/dashboard/DashboardSection";
import { ItemList } from "@/components/dashboard/ItemList";
import { getPinnedItems, getRecentItems } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";

// Pinned and Recently used load together, so a Pinned section that turns out
// empty never pops in or out above Recently used.
export async function DashboardItems() {
  const userId = await getCurrentUserId();
  const [pinnedItems, recentItems] = await Promise.all([
    getPinnedItems(userId),
    getRecentItems(userId),
  ]);

  return (
    <>
      {pinnedItems.length > 0 && (
        <DashboardSection title="Pinned" icon={Pin}>
          <ItemList items={pinnedItems} emptyMessage="Pin an item to keep it here." />
        </DashboardSection>
      )}

      <DashboardSection title="Recently used" icon={Clock}>
        <ItemList items={recentItems} emptyMessage="Items you open or copy show up here." />
      </DashboardSection>
    </>
  );
}
