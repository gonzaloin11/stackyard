import { signInWithGitHub } from "@/actions/auth";
import { GitHubIcon } from "@/components/auth/GitHubIcon";
import { Button } from "@/components/ui/button";

interface GitHubSignInFormProps {
  callbackUrl: string;
}

export function GitHubSignInForm({ callbackUrl }: GitHubSignInFormProps) {
  return (
    <form action={signInWithGitHub}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Button type="submit" variant="outline" className="w-full">
        <GitHubIcon />
        Sign in with GitHub
      </Button>
    </form>
  );
}
