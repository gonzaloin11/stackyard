import type { Session } from "next-auth";
import { io } from "next/cache";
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
