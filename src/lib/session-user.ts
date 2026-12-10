import type { JWT } from "next-auth/jwt";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

// cache() dedupes the lookup across every auth() call in one server render
const userExists = cache(async (userId: string): Promise<boolean> => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  return user !== null;
});

// JWT sessions never touch the database on their own, so a token outlives a deleted user.
// Returning null makes Auth.js treat the request as signed out and clear the cookie where it can.
// Fails open: a database error keeps the session rather than signing everyone out.
export async function keepTokenIfUserExists(token: JWT): Promise<JWT | null> {
  if (!token.sub) return token;

  try {
    return (await userExists(token.sub)) ? token : null;
  } catch (error) {
    console.error("Session user check failed; keeping the session", error);
    return token;
  }
}
