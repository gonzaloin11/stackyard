import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";

// Edge-safe config shared with src/proxy.ts: no adapter, no Prisma import
export default {
  providers: [GitHub],
  callbacks: {
    session({ session, token }) {
      if (!token.sub) return session;
      return { ...session, user: { ...session.user, id: token.sub } };
    },
  },
} satisfies NextAuthConfig;
