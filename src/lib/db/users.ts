import { cache } from "react";
import { prisma } from "@/lib/prisma";

// Placeholder until Auth.js: the dashboard reads the seeded demo user's data.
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

// cache() dedupes the lookup across every component in one request
export const getCurrentUserId = cache(async (): Promise<string> => {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
    select: { id: true },
  });

  if (!user) {
    throw new Error(`Demo user ${DEMO_USER_EMAIL} not found. Run \`npx prisma db seed\`.`);
  }

  return user.id;
});
