import { signInWithGitHub } from "@/actions/auth";
import { GitHubIcon } from "@/components/auth/GitHubIcon";
import { Button } from "@/components/ui/button";

interface GitHubSignInFormProps {
  callbackUrl: string;
  // GitHub creates the account on first use, so register can say "Sign up"
  label?: string;
}

export function GitHubSignInForm({ callbackUrl, label = "Sign in with GitHub" }: GitHubSignInFormProps) {
  return (
    <form action={signInWithGitHub}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Button type="submit" variant="outline" className="w-full">
        <GitHubIcon />
        {label}
      </Button>
    </form>
  );
}
