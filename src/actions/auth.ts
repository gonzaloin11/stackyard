"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";
import { EMAIL_NOT_VERIFIED, INVALID_CREDENTIALS, SIGN_IN_FAILED } from "@/lib/auth-errors";
import { safeCallbackUrl } from "@/lib/auth-redirect";
import { EMAIL_NOT_VERIFIED_CODE } from "@/lib/credentials";
import { resendVerificationLink } from "@/lib/email-verification";
import { isEmailVerificationEnabled } from "@/lib/flags";
import { emailSchema, signInSchema } from "@/lib/validations/auth";

export interface SignInState {
  success: boolean;
  // Set when the password was right but the email isn't verified, so the form can offer a new link
  data: { unverifiedEmail: string } | null;
  error: string | null;
}

export interface ResendVerificationState {
  success: boolean;
  data: null;
  error: string | null;
}

const SIGN_IN_PAGE = "/sign-in";

function failure(error: string, data: SignInState["data"] = null): SignInState {
  return { success: false, data, error };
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
    if (error instanceof CredentialsSignin && error.code === EMAIL_NOT_VERIFIED_CODE) {
      return failure(EMAIL_NOT_VERIFIED, { unverifiedEmail: parsed.data.email });
    }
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

// Always answers the same way, so the form can't be used to find out which emails have accounts
export async function resendVerificationEmail(
  _prevState: ResendVerificationState,
  formData: FormData,
): Promise<ResendVerificationState> {
  if (!isEmailVerificationEnabled()) {
    return { success: false, data: null, error: "Email verification is turned off. Sign in instead." };
  }

  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { success: false, data: null, error: "Enter a valid email address" };

  try {
    await resendVerificationLink(parsed.data);
  } catch (error) {
    console.error("Resending the verification email failed", error);
    return { success: false, data: null, error: "Couldn't send the email. Try again." };
  }
  return { success: true, data: null, error: null };
}
