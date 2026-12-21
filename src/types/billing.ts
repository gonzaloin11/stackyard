// What the create dialogs need to hint at the Free plan's limits. Pro users (and everyone while
// gating is off) carry no counts: no limit applies to them.
export type PlanUsage = { hasProAccess: true } | { hasProAccess: false; items: number; collections: number };

// The Free branch: the counts the Free plan hints show
export type FreePlanUsage = Extract<PlanUsage, { hasProAccess: false }>;
