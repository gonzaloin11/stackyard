import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { loadForSession } from "@/lib/session-loader";
import { hasProAccess } from "@/lib/usage-limits";
import type { PlanUsage } from "@/types/billing";

// The signed-in user's plan and usage, which AppShell sends to the client as a promise for the
// create dialogs' hints. Hints only: the create transactions are the real check. It never
// redirects or rejects, since a promise read with use() would reach the dialogs as a crash; null
// when signed out or when a query fails, and the dialogs then show no hint.
export async function loadPlanUsage(): Promise<PlanUsage | null> {
  return loadForSession("Loading the plan usage", { signedOut: null, failed: null }, async (user) => {
    if (hasProAccess(user.isPro)) return { hasProAccess: true };

    const [itemStats, collectionStats] = await Promise.all([getItemStats(user.id), getCollectionStats(user.id)]);
    return { hasProAccess: false, items: itemStats.items, collections: collectionStats.collections };
  });
}
