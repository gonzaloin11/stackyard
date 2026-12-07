import { StatsCards } from "@/components/dashboard/StatsCards";
import { getItemStats } from "@/lib/dashboard";
import { getCollectionStats } from "@/lib/db/collections";
import { getCurrentUserId } from "@/lib/db/users";

// Collection counts come from the database; item counts stay on mock data for now
export async function StatsOverview() {
  const userId = await getCurrentUserId();
  const collectionStats = await getCollectionStats(userId);

  return <StatsCards stats={{ ...getItemStats(), ...collectionStats }} />;
}
