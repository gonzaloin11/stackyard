"use server";

import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { aiErrorDetails, aiErrorMessage } from "@/lib/ai/request";
import { suggestTags } from "@/lib/ai/tags";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { assertProAccess } from "@/lib/db/usage-limits";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { PlanLimitError } from "@/lib/usage-limits";
import { autoTagInputSchema } from "@/lib/validations/ai";

// data: new tag suggestions, lowercase; empty when the model had nothing the item doesn't already have
export type GenerateAutoTagsState = ActionState<
  string[],
  {
    // A Free user asked: the form offers an upgrade
    upgradeRequired?: boolean;
  }
>;

function failure(error: string): GenerateAutoTagsState {
  return actionFailure(error);
}

// Tag suggestions for the item forms' current values. Nothing is saved: the user accepts each tag
// into the form, and Save stores them. The cheap local refusals run before the paid call.
export async function generateAutoTags(data: unknown): Promise<GenerateAutoTagsState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = autoTagInputSchema.safeParse(data);
  if (!parsed.success) return failure(firstIssueMessage(parsed.error, "Couldn't read this item."));

  try {
    await assertProAccess(userId, "ai");

    const limit = await checkRateLimit("ai", userId);
    if (!limit.success) return failure(rateLimitMessage(limit.reset));

    const tags = await suggestTags(userId, parsed.data);
    return { success: true, data: tags, error: null };
  } catch (error) {
    // An expected answer for a Free user, not a failure worth logging
    if (error instanceof PlanLimitError) return actionFailure(error.message, { upgradeRequired: true });
    // Metadata only: the item's content never reaches the logs
    console.error("Suggesting tags failed", aiErrorDetails(error));
    return failure(aiErrorMessage(error));
  }
}
