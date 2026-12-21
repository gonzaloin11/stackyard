"use server";

import { signOut } from "@/auth";
import {
  changeUserPassword,
  deleteUserAccount,
  type ChangePasswordResult,
  type DeleteAccountResult,
} from "@/lib/account";
import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { changePasswordSchema, deleteAccountSchema } from "@/lib/validations/auth";

export type ChangePasswordState = ActionState<null>;

export type DeleteAccountState = ActionState<null>;

const SIGN_IN_PAGE = "/sign-in";
const SIGN_IN_AFTER_DELETE = "/sign-in?deleted=1";
const DEMO_LOCKED = "The demo account is shared, so it can't be changed or deleted.";

const CHANGE_PASSWORD_ERRORS: Record<Exclude<ChangePasswordResult, "changed" | "not-found">, string> = {
  "wrong-password": "Current password is incorrect",
  "no-password": "This account signs in with GitHub and has no password to change.",
  demo: DEMO_LOCKED,
};

const DELETE_ACCOUNT_ERRORS: Record<Exclude<DeleteAccountResult, "deleted" | "not-found">, string> = {
  "wrong-password": "Password is incorrect",
  "wrong-email": "That isn't your account email",
  demo: DEMO_LOCKED,
  "billing-failed":
    "Couldn't cancel your subscription, so your account wasn't deleted. Try again, or cancel it in Manage billing first.",
};

export async function changePassword(formData: FormData): Promise<ChangePasswordState> {
  const userId = await getSignedInUserId();
  if (!userId) return actionFailure(SIGNED_OUT_MESSAGE);

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return actionFailure(firstIssueMessage(parsed.error, "Invalid password"));
  }

  const limit = await checkRateLimit("changePassword", userId);
  if (!limit.success) return actionFailure(rateLimitMessage(limit.reset));

  let result: ChangePasswordResult;
  try {
    result = await changeUserPassword(userId, parsed.data.currentPassword, parsed.data.password);
  } catch (error) {
    console.error("Changing the password failed", error);
    return actionFailure("Couldn't change your password. Try again.");
  }

  // The session outlived the account (deleted elsewhere): end it. signOut redirects by throwing.
  if (result === "not-found") await signOut({ redirectTo: SIGN_IN_PAGE });
  else if (result !== "changed") return actionFailure(CHANGE_PASSWORD_ERRORS[result]);
  return { success: true, data: null, error: null };
}

export async function deleteAccount(formData: FormData): Promise<DeleteAccountState> {
  const userId = await getSignedInUserId();
  if (!userId) return actionFailure(SIGNED_OUT_MESSAGE);

  // FormData.get returns null for a missing field; the schema treats absent as undefined
  const parsed = deleteAccountSchema.safeParse({
    password: formData.get("password") ?? undefined,
    email: formData.get("email") ?? undefined,
  });
  if (!parsed.success) {
    return actionFailure(firstIssueMessage(parsed.error, "Confirm to delete"));
  }

  const limit = await checkRateLimit("deleteAccount", userId);
  if (!limit.success) return actionFailure(rateLimitMessage(limit.reset));

  try {
    const result = await deleteUserAccount(userId, parsed.data);
    if (result !== "deleted" && result !== "not-found") {
      return actionFailure(DELETE_ACCOUNT_ERRORS[result]);
    }
  } catch (error) {
    console.error("Deleting the account failed", error);
    return actionFailure("Couldn't delete your account. Try again.");
  }

  // Outside the try: signOut redirects by throwing. "not-found" also lands here, ending the stale session.
  await signOut({ redirectTo: SIGN_IN_AFTER_DELETE });
  return { success: true, data: null, error: null };
}
