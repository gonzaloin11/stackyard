import { FREE_LIMITS } from "@/lib/constants/limits";
import { isFeatureGatingEnabled } from "@/lib/flags";

// Pro features are open to everyone while gating is off (development)
export function hasProAccess(isPro: boolean): boolean {
  return isPro || !isFeatureGatingEnabled();
}

export type PlanLimit = "items" | "collections" | "files" | "ai";

const LIMIT_MESSAGES: Record<PlanLimit, string> = {
  items: `Free accounts hold up to ${FREE_LIMITS.items} items. Upgrade to Pro for unlimited items.`,
  collections: `Free accounts hold up to ${FREE_LIMITS.collections} collections. Upgrade to Pro for unlimited collections.`,
  files: "Files and images are a Pro feature. Upgrade to Pro to upload them.",
  ai: "AI features are part of Pro. Upgrade to Pro to use them.",
};

// Thrown inside a create transaction, so nothing is written; the action answers with an upgrade prompt
export class PlanLimitError extends Error {
  constructor(readonly limit: PlanLimit) {
    super(LIMIT_MESSAGES[limit]);
    this.name = "PlanLimitError";
  }
}
