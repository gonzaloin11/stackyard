"use server";

import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import type { EditorPreferences } from "@/lib/constants/editor-preferences";
import { saveEditorPreferences } from "@/lib/db/users";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { editorPreferencesSchema } from "@/lib/validations/editor-preferences";

export type UpdateEditorPreferencesState = ActionState<EditorPreferences>;

function failure(error: string): UpdateEditorPreferencesState {
  return actionFailure(error);
}

// Saves the whole set the settings form sends. Every change sends every field, so the last save to
// arrive always holds the latest choices.
export async function updateEditorPreferences(data: unknown): Promise<UpdateEditorPreferencesState> {
  const userId = await getSignedInUserId();
  if (!userId) return failure(SIGNED_OUT_MESSAGE);

  const parsed = editorPreferencesSchema.safeParse(data);
  if (!parsed.success) return failure(firstIssueMessage(parsed.error, "Invalid editor preferences"));

  const limit = await checkRateLimit("editorPreferences", userId);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

  try {
    // false: the session outlived the account (deleted elsewhere)
    const saved = await saveEditorPreferences(userId, parsed.data);
    if (!saved) return failure(SIGNED_OUT_MESSAGE);
    return { success: true, data: parsed.data, error: null };
  } catch (error) {
    console.error("Saving the editor preferences failed", error);
    return failure("Couldn't save your editor preferences. Try again.");
  }
}
