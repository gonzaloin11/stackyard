export type ActionOutcome = "success" | "notFound" | "upgrade" | "error";

// The flags a server action's answer may carry (see ActionState)
export interface ActionResultFlags {
  success: boolean;
  notFound?: boolean;
  upgradeRequired?: boolean;
}

// What a form does with an action's answer. A row that's gone wins over a plan refusal: there is
// nothing left to upgrade for.
export function classifyActionResult(result: ActionResultFlags): ActionOutcome {
  if (result.success) return "success";
  if (result.notFound) return "notFound";
  if (result.upgradeRequired) return "upgrade";
  return "error";
}
