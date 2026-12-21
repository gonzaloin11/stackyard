import type { Prisma } from "@/generated/prisma/client";
import { FREE_LIMITS } from "@/lib/constants/limits";
import { isFileItemType } from "@/lib/files";
import { prisma } from "@/lib/prisma";
import { hasProAccess, PlanLimitError, type PlanLimit } from "@/lib/usage-limits";

type Tx = Prisma.TransactionClient;

// A user row that can't be found counts as Free
async function userHasProAccess(tx: Tx, userId: string): Promise<boolean> {
  const user = await tx.user.findUnique({ where: { id: userId }, select: { isPro: true } });
  return hasProAccess(user?.isPro ?? false);
}

/**
 * Throws PlanLimitError when a Free user is at the item limit or creates a file or image item.
 * Call inside a Serializable transaction, so two parallel creates can't both pass the count.
 */
export async function assertCanCreateItem(tx: Tx, userId: string, type: string): Promise<void> {
  if (await userHasProAccess(tx, userId)) return;
  if (isFileItemType(type)) throw new PlanLimitError("files");
  const items = await tx.item.count({ where: { userId } });
  if (items >= FREE_LIMITS.items) throw new PlanLimitError("items");
}

/**
 * Throws PlanLimitError when a Free user is at the collection limit.
 * Call inside a Serializable transaction, so two parallel creates can't both pass the count.
 */
export async function assertCanCreateCollection(tx: Tx, userId: string): Promise<void> {
  if (await userHasProAccess(tx, userId)) return;
  const collections = await tx.collection.count({ where: { userId } });
  if (collections >= FREE_LIMITS.collections) throw new PlanLimitError("collections");
}

// For pages that show Pro-only features (/items/files and /items/images send Free users to /upgrade)
export async function hasUserProAccess(userId: string): Promise<boolean> {
  return userHasProAccess(prisma, userId);
}

// For Pro-only actions and routes outside a transaction (uploads and AI now; ZIP export later).
// The limit picks the upgrade message; uploads keep the default.
export async function assertProAccess(userId: string, limit: PlanLimit = "files"): Promise<void> {
  if (!(await hasUserProAccess(userId))) throw new PlanLimitError(limit);
}
