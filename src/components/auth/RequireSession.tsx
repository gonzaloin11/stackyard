import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

interface RequireSessionProps {
  // Where to come back to after signing in
  callbackUrl: string;
}

// The proxy only checks that the cookie decodes; it can't reach the database. getSession() here
// also checks the user still exists, so a session that outlived its account lands on sign-in.
// Reads the session cookie, so it renders at request time inside <Suspense>.
export async function RequireSession({ callbackUrl }: RequireSessionProps) {
  const session = await getSession();
  if (!session?.user?.id) redirect(`/sign-in?${new URLSearchParams({ callbackUrl })}`);
  return null;
}
