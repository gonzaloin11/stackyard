import type { JWT } from "next-auth/jwt";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

interface TokenUser {
  isPro: boolean;
}

// cache() dedupes the lookup across every auth() call in one server render
const findTokenUser = cache(async (userId: string): Promise<TokenUser | null> => {
  return prisma.user.findUnique({ where: { id: userId }, select: { id: true, isPro: true } });
});

// JWT sessions never touch the database on their own, so a token outlives a deleted user and keeps
// a stale isPro. This refreshes isPro from the user row on every request (a webhook's change shows
// on the next one). Returning null makes Auth.js treat the request as signed out and clear the
// cookie where it can. Fails open: a database error keeps the session as it was rather than
// signing everyone out.
export async function refreshTokenUser(token: JWT): Promise<JWT | null> {
  if (!token.sub) return token;

  try {
    const user = await findTokenUser(token.sub);
    return user ? { ...token, isPro: user.isPro } : null;
  } catch (error) {
    console.error("Session user check failed; keeping the session", error);
    return token;
  }
}
