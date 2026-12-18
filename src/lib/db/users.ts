import { redirect } from "next/navigation";
import { cache } from "react";
import type { EditorPreferences } from "@/lib/constants/editor-preferences";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { parseEditorPreferences } from "@/lib/validations/editor-preferences";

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

export interface BillingUser {
  id: string;
  email: string;
  isPro: boolean;
  stripeCustomerId: string | null;
  stripePriceId: string | null;
  stripeSubscriptionStatus: string | null;
  stripeCurrentPeriodEnd: Date | null;
  stripeCancelAt: Date | null;
  isDemo: boolean;
}

// The billing fields of the user's own row, for checkout, the portal and the Billing card.
// null when the session outlives the user.
export async function getBillingUser(userId: string): Promise<BillingUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      isPro: true,
      stripeCustomerId: true,
      stripePriceId: true,
      stripeSubscriptionStatus: true,
      stripeCurrentPeriodEnd: true,
      stripeCancelAt: true,
    },
  });
  if (!user) return null;

  return { ...user, isDemo: user.email === DEMO_USER_EMAIL };
}

// cache() dedupes the redirect check across every component in one request. getSession() already
// returns null when the user was deleted, so no lookup is needed here. The sidebar callers render
// in the (app) layout, which doesn't know the current path, so the redirect carries no callbackUrl.
export const getCurrentUserId = cache(async (): Promise<string> => {
  const session = await getSession();
  if (!session?.user?.id) redirect("/sign-in");
  return session.user.id;
});

// The user's code editor settings, with defaults for anything never saved or no longer valid
export async function getEditorPreferences(userId: string): Promise<EditorPreferences> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { editorPreferences: true } });
  return parseEditorPreferences(user?.editorPreferences);
}

// Replaces the whole object. updateMany so a user deleted meanwhile answers false instead of throwing.
export async function saveEditorPreferences(userId: string, preferences: EditorPreferences): Promise<boolean> {
  const { count } = await prisma.user.updateMany({ where: { id: userId }, data: { editorPreferences: preferences } });
  return count > 0;
}
