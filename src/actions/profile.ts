"use server";

import { signOut } from "@/auth";
import {
  changeUserPassword,
  deleteUserAccount,
  type ChangePasswordResult,
  type DeleteAccountResult,
} from "@/lib/account";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { changePasswordSchema, deleteAccountSchema } from "@/lib/validations/auth";

export interface ChangePasswordState {
  success: boolean;
  data: null;
  error: string | null;
}

export interface DeleteAccountState {
  success: boolean;
  data: null;
  error: string | null;
}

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
  if (!userId) return { success: false, data: null, error: SIGNED_OUT_MESSAGE };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { success: false, data: null, error: parsed.error.issues[0]?.message ?? "Invalid password" };
  }

  const limit = await checkRateLimit("changePassword", userId);
  if (!limit.success) return { success: false, data: null, error: rateLimitMessage(limit.reset) };

  let result: ChangePasswordResult;
  try {
    result = await changeUserPassword(userId, parsed.data.currentPassword, parsed.data.password);
  } catch (error) {
    console.error("Changing the password failed", error);
    return { success: false, data: null, error: "Couldn't change your password. Try again." };
  }

  // The session outlived the account (deleted elsewhere): end it. signOut redirects by throwing.
  if (result === "not-found") await signOut({ redirectTo: SIGN_IN_PAGE });
  else if (result !== "changed") return { success: false, data: null, error: CHANGE_PASSWORD_ERRORS[result] };
  return { success: true, data: null, error: null };
}

export async function deleteAccount(formData: FormData): Promise<DeleteAccountState> {
  const userId = await getSignedInUserId();
  if (!userId) return { success: false, data: null, error: SIGNED_OUT_MESSAGE };

  // FormData.get returns null for a missing field; the schema treats absent as undefined
  const parsed = deleteAccountSchema.safeParse({
    password: formData.get("password") ?? undefined,
    email: formData.get("email") ?? undefined,
  });
  if (!parsed.success) {
    return { success: false, data: null, error: parsed.error.issues[0]?.message ?? "Confirm to delete" };
  }

  const limit = await checkRateLimit("deleteAccount", userId);
  if (!limit.success) return { success: false, data: null, error: rateLimitMessage(limit.reset) };

  try {
    const result = await deleteUserAccount(userId, parsed.data);
    if (result !== "deleted" && result !== "not-found") {
      return { success: false, data: null, error: DELETE_ACCOUNT_ERRORS[result] };
    }
  } catch (error) {
    console.error("Deleting the account failed", error);
    return { success: false, data: null, error: "Couldn't delete your account. Try again." };
  }

  // Outside the try: signOut redirects by throwing. "not-found" also lands here, ending the stale session.
  await signOut({ redirectTo: SIGN_IN_AFTER_DELETE });
  return { success: true, data: null, error: null };
}
