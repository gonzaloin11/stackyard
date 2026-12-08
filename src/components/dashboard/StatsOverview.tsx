import { StatsCards } from "@/components/dashboard/StatsCards";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getCurrentUserId } from "@/lib/db/users";

export async function StatsOverview() {
  const userId = await getCurrentUserId();
  const [itemStats, collectionStats] = await Promise.all([
    getItemStats(userId),
    getCollectionStats(userId),
  ]);

  return <StatsCards stats={{ ...itemStats, ...collectionStats }} />;
}
