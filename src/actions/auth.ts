"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";
import { EMAIL_NOT_VERIFIED, INVALID_CREDENTIALS, SIGN_IN_FAILED } from "@/lib/auth-errors";
import { safeCallbackUrl } from "@/lib/auth-redirect";
import { EMAIL_NOT_VERIFIED_CODE } from "@/lib/credentials";
import { resendVerificationLink } from "@/lib/email-verification";
import { isEmailVerificationEnabled } from "@/lib/flags";
import { resetPasswordWithToken, sendPasswordResetLink, type ResetPasswordResult } from "@/lib/password-reset";
import { checkRateLimit, getClientIp, rateLimitMessage } from "@/lib/rate-limit";
import { emailSchema, resetPasswordSchema, signInSchema } from "@/lib/validations/auth";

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

export interface ForgotPasswordState {
  success: boolean;
  data: null;
  error: string | null;
}

export interface ResetPasswordState {
  success: boolean;
  // Set when the link is expired, invalid or already used, so the form can point to a new one
  data: { needsNewLink: true } | null;
  error: string | null;
}

const SIGN_IN_PAGE = "/sign-in";
const SIGN_IN_AFTER_RESET = "/sign-in?reset=1";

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

  const limit = await checkRateLimit("signIn", await getClientIp(), parsed.data.email);
  if (!limit.success) return failure(rateLimitMessage(limit.reset));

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

  const limit = await checkRateLimit("resendVerification", await getClientIp(), parsed.data);
  if (!limit.success) return { success: false, data: null, error: rateLimitMessage(limit.reset) };

  try {
    await resendVerificationLink(parsed.data);
  } catch (error) {
    console.error("Resending the verification email failed", error);
    return { success: false, data: null, error: "Couldn't send the email. Try again." };
  }
  return { success: true, data: null, error: null };
}

// Always answers the same way, and in the same time, so the form can't be used to find out
// which emails have accounts: the lookup and the email run in after(), once the response is sent
export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { success: false, data: null, error: "Enter a valid email address" };

  // By IP only, so a blocked answer says nothing about the email
  const limit = await checkRateLimit("forgotPassword", await getClientIp());
  if (!limit.success) return { success: false, data: null, error: rateLimitMessage(limit.reset) };

  after(async () => {
    try {
      await sendPasswordResetLink(email.data);
    } catch (error) {
      console.error("Requesting a password reset failed", error);
    }
  });
  return { success: true, data: null, error: null };
}

export async function resetPassword(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { success: false, data: null, error: parsed.error.issues[0]?.message ?? "Invalid password" };
  }

  const limit = await checkRateLimit("resetPassword", await getClientIp());
  if (!limit.success) return { success: false, data: null, error: rateLimitMessage(limit.reset) };

  let result: ResetPasswordResult;
  try {
    result = await resetPasswordWithToken(formData.get("token"), parsed.data.password);
  } catch (error) {
    console.error("Resetting the password failed", error);
    return { success: false, data: null, error: "Couldn't reset your password. Try again." };
  }

  if (result.status === "expired") {
    return { success: false, data: { needsNewLink: true }, error: "This reset link has expired." };
  }
  if (result.status === "invalid") {
    return { success: false, data: { needsNewLink: true }, error: "This reset link is invalid or was already used." };
  }
  // Outside the try: redirect() works by throwing
  redirect(SIGN_IN_AFTER_RESET);
}
