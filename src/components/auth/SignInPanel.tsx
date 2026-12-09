import { GitHubSignInForm } from "@/components/auth/GitHubSignInForm";
import { SignInForm } from "@/components/auth/SignInForm";
import { signInErrorMessage } from "@/lib/auth-errors";
import { safeCallbackUrl } from "@/lib/auth-redirect";

interface SignInPanelProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reads the query string, so it renders at request time inside the page's <Suspense>
export async function SignInPanel({ searchParams }: SignInPanelProps) {
  const { callbackUrl, error, registered } = await searchParams;
  const safeUrl = safeCallbackUrl(callbackUrl);

  return (
    <div className="grid gap-4">
      <SignInForm
        callbackUrl={safeUrl}
        initialError={signInErrorMessage(error)}
        isNewAccount={registered === "1"}
      />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <GitHubSignInForm callbackUrl={safeUrl} />
    </div>
  );
}
