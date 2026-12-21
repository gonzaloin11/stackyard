import type { Session } from "next-auth";
import { unstable_rethrow } from "next/navigation";
import { getSession } from "@/lib/session";

// The signed-in user, id guaranteed
export type SessionUser = Session["user"] & { id: string };

interface LoadFallbacks<T> {
  // No session, or a session without a user id
  signedOut: T;
  // Reading the session or the data threw
  failed: T;
}

// Loads the signed-in user's data for a promise AppShell streams to the client. It never redirects
// or rejects: a redirect or error inside a promise read with use() reaches the client as a crash.
// A failure logs "<label> failed" and returns the failed value. Kept out of session.ts so tests that
// mock @/lib/session with getSession alone keep working.
export async function loadForSession<T>(
  label: string,
  fallbacks: LoadFallbacks<T>,
  load: (user: SessionUser) => Promise<T>,
): Promise<T> {
  try {
    const session = await getSession();
    const user = session?.user;
    if (!user?.id) return fallbacks.signedOut;
    return await load(user);
  } catch (error) {
    // Next's own control-flow errors (a prerender bail-out) must not be swallowed here
    unstable_rethrow(error);
    console.error(`${label} failed`, error);
    return fallbacks.failed;
  }
}
