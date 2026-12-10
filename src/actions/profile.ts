"use server";

import { auth, signOut } from "@/auth";
import { changeUserPassword, deleteUserAccount, type ChangePasswordResult } from "@/lib/account";
import { changePasswordSchema } from "@/lib/validations/auth";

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
const SIGNED_OUT = "Your session has ended. Sign in again.";
const DEMO_LOCKED = "The demo account is shared, so it can't be changed or deleted.";

const CHANGE_PASSWORD_ERRORS: Record<Exclude<ChangePasswordResult, "changed" | "not-found">, string> = {
  "wrong-password": "Current password is incorrect",
  "no-password": "This account signs in with GitHub and has no password to change.",
  demo: DEMO_LOCKED,
};

async function currentUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function changePassword(formData: FormData): Promise<ChangePasswordState> {
  const userId = await currentUserId();
  if (!userId) return { success: false, data: null, error: SIGNED_OUT };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { success: false, data: null, error: parsed.error.issues[0]?.message ?? "Invalid password" };
  }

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

export async function deleteAccount(): Promise<DeleteAccountState> {
  const userId = await currentUserId();
  if (!userId) return { success: false, data: null, error: SIGNED_OUT };

  try {
    const result = await deleteUserAccount(userId);
    if (result === "demo") return { success: false, data: null, error: DEMO_LOCKED };
  } catch (error) {
    console.error("Deleting the account failed", error);
    return { success: false, data: null, error: "Couldn't delete your account. Try again." };
  }

  // Outside the try: signOut redirects by throwing. "not-found" also lands here, ending the stale session.
  await signOut({ redirectTo: SIGN_IN_AFTER_DELETE });
  return { success: true, data: null, error: null };
}
