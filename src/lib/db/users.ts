import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

// The shared seeded demo account: its password can't be changed and it can't be deleted.
export const DEMO_USER_EMAIL = "demo@devstash.io";

export interface ProfileUser {
  email: string;
  name: string | null;
  image: string | null;
  createdAt: Date;
  // Credentials users have a password hash; GitHub-only users don't. The hash never leaves this module.
  hasPassword: boolean;
  isDemo: boolean;
}

// null when the session outlives the user (deleted while a JWT was still valid)
export async function getProfileUser(userId: string): Promise<ProfileUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true, image: true, createdAt: true, password: true },
  });
  if (!user) return null;

  const { password, ...profile } = user;
  return { ...profile, hasPassword: password !== null, isDemo: user.email === DEMO_USER_EMAIL };
}

// cache() dedupes the redirect check across every component in one request. getSession() already
// returns null when the user was deleted, so no lookup is needed here. The sidebar callers render
// in the (app) layout, which doesn't know the current path, so the redirect carries no callbackUrl.
export const getCurrentUserId = cache(async (): Promise<string> => {
  const session = await getSession();
  if (!session?.user?.id) redirect("/sign-in");
  return session.user.id;
});
