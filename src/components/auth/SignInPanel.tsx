import { GitHubSignInForm } from "@/components/auth/GitHubSignInForm";
import { OrDivider } from "@/components/auth/OrDivider";
import { SignInForm } from "@/components/auth/SignInForm";
import { signInErrorMessage } from "@/lib/auth-errors";
import { safeCallbackUrl } from "@/lib/auth-redirect";
import type { SearchParams } from "@/types/routing";

// Success message for the redirects that land here: after verifying, after resetting the
// password, after registering while email verification is turned off, or after deleting the account
function signInNotice(registered: unknown, verified: unknown, reset: unknown, deleted: unknown): string | null {
  if (deleted === "1") return "Your account was deleted.";
  if (reset === "1") return "Password updated. Sign in with your new password.";
  if (verified === "1") return "Email verified. Sign in to continue.";
  if (registered === "1") return "Account created. Sign in to continue.";
  return null;
}

interface SignInPanelProps {
  searchParams: SearchParams;
}

// Reads the query string, so it renders at request time inside the page's <Suspense>
export async function SignInPanel({ searchParams }: SignInPanelProps) {
  const { callbackUrl, error, registered, verified, reset, deleted } = await searchParams;
  const safeUrl = safeCallbackUrl(callbackUrl);

  return (
    <div className="grid gap-4">
      <SignInForm
        callbackUrl={safeUrl}
        initialError={signInErrorMessage(error)}
        notice={signInNotice(registered, verified, reset, deleted)}
      />
      <OrDivider />
      <GitHubSignInForm callbackUrl={safeUrl} />
    </div>
  );
}
