"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { INVALID_CREDENTIALS, SIGN_IN_FAILED } from "@/lib/auth-errors";
import { safeCallbackUrl } from "@/lib/auth-redirect";
import { signInSchema } from "@/lib/validations/auth";

export interface SignInState {
  success: boolean;
  data: null;
  error: string | null;
}

const SIGN_IN_PAGE = "/sign-in";

function failure(error: string): SignInState {
  return { success: false, data: null, error };
}

export async function signInWithCredentials(
  _prevState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return failure(INVALID_CREDENTIALS);

  try {
    // Throws Next's redirect on success, so nothing after this line runs
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: safeCallbackUrl(formData.get("callbackUrl")),
    });
    return failure(SIGN_IN_FAILED);
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    if (error.type === "CredentialsSignin") return failure(INVALID_CREDENTIALS);
    console.error("Credentials sign-in failed", error.type);
    return failure(SIGN_IN_FAILED);
  }
}

export async function signInWithGitHub(formData: FormData): Promise<void> {
  await signIn("github", { redirectTo: safeCallbackUrl(formData.get("callbackUrl")) });
}

export async function signOutUser(): Promise<void> {
  await signOut({ redirectTo: SIGN_IN_PAGE });
}
