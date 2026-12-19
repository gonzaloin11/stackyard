import { unstable_rethrow } from "next/navigation";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getSession } from "@/lib/session";
import { hasProAccess } from "@/lib/usage-limits";
import type { PlanUsage } from "@/types/billing";

// The signed-in user's plan and usage, which AppShell sends to the client as a promise for the
// create dialogs' hints. Hints only: the create transactions are the real check. It never
// redirects or rejects, since a promise read with use() would reach the dialogs as a crash; null
// when signed out or when a query fails, and the dialogs then show no hint.
export async function loadPlanUsage(): Promise<PlanUsage | null> {
  try {
    const session = await getSession();
    const user = session?.user;
    if (!user?.id) return null;
    if (hasProAccess(user.isPro)) return { hasProAccess: true };

    const [itemStats, collectionStats] = await Promise.all([getItemStats(user.id), getCollectionStats(user.id)]);
    return { hasProAccess: false, items: itemStats.items, collections: collectionStats.collections };
  } catch (error) {
    // Next's own control-flow errors (a prerender bail-out) must not be swallowed here
    unstable_rethrow(error);
    console.error("Loading the plan usage failed", error);
    return null;
  }
}
