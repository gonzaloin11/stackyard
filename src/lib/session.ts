import type { Session } from "next-auth";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";

// The one session read for server components. With partial prefetching, cookies() can resolve
// during a runtime prerender, and auth() then reads the time and random bytes to re-encode the
// JWT, which Next rejects there even inside <Suspense>. io() keeps auth() out of every prerender;
// it resolves at once during a request, in cache scopes and in tests. cache() runs the decode once
// per request. Server actions don't prerender, so they keep calling auth() directly.
export const getSession = cache(async (): Promise<Session | null> => {
  await io();
  return auth();
});

// The sign-in page, coming back to callbackPath afterwards
export function signInPath(callbackPath: string): string {
  return `/sign-in?${new URLSearchParams({ callbackUrl: callbackPath })}`;
}

// The signed-in user's id for a page's server component, or a redirect to sign-in that comes back
// to callbackPath. The proxy already redirects signed-out requests; this covers a session without
// an id, and getSession() treats a session that outlived its account as signed out.
export async function requireSessionUserId(callbackPath: string): Promise<string> {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) redirect(signInPath(callbackPath));
  return userId;
}

// The signed-in user's id for server actions and route handlers, or null when signed out. They
// call auth() directly, as above. Route handlers must call it outside any try/catch: during a
// prerender it throws Next's bail-out, which must not be caught.
export async function getSignedInUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
