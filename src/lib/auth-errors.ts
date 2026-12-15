// One message for unknown email and wrong password: never reveal whether an account exists
export const INVALID_CREDENTIALS = "Invalid email or password";
export const SIGN_IN_FAILED = "Sign-in failed. Try again.";
export const EMAIL_NOT_VERIFIED = "Verify your email before signing in. Check your inbox for the link.";
// For a request made after the session ended: server actions, uploads and the item drawer
export const SIGNED_OUT_MESSAGE = "Your session has ended. Sign in again.";

const URL_ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: INVALID_CREDENTIALS,
  OAuthAccountNotLinked: "This email already uses another sign-in method. Sign in with that method.",
  AccessDenied: "Access denied.",
};

// Maps the ?error= type Auth.js adds when it redirects to the sign-in page
export function signInErrorMessage(type: unknown): string | null {
  if (typeof type !== "string" || type === "") return null;
  return URL_ERROR_MESSAGES[type] ?? SIGN_IN_FAILED;
}
