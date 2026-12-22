import type { z } from "zod";

// The answer every server action returns: the saved data, or a message to show. Extra carries an
// action's own fields (fieldErrors, notFound, upgradeRequired).
export type ActionState<T, Extra extends object = object> = {
  success: boolean;
  data: T | null;
  error: string | null;
} & Extra;

// A form's state before anything was submitted: no data and no error to show
export const IDLE_ACTION_STATE: ActionState<never> = { success: false, data: null, error: null };

export function actionFailure<T, Extra extends object = object>(
  error: string,
  extra?: Extra,
): ActionState<T, Extra> {
  return { success: false, data: null, error, ...extra } as ActionState<T, Extra>;
}

// The message of the first failed check, for the form's one-line error
export function firstIssueMessage(error: z.ZodError, fallback: string): string {
  return error.issues[0]?.message ?? fallback;
}
