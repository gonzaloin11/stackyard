import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";

export const CREDENTIALS_FIELDS = {
  email: { label: "Email", type: "email" },
  password: { label: "Password", type: "password" },
};

// Edge-safe config shared with src/proxy.ts: no adapter, no Prisma import
export default {
  providers: [
    GitHub,
    // Placeholder: src/auth.ts swaps in the real bcrypt check, which needs Prisma
    Credentials({ credentials: CREDENTIALS_FIELDS, authorize: () => null }),
  ],
  // Auth.js sends its own sign-in redirects and errors (?error=...) here
  pages: { signIn: "/sign-in" },
  callbacks: {
    session({ session, token }) {
      if (!token.sub) return session;
      return { ...session, user: { ...session.user, id: token.sub } };
    },
  },
} satisfies NextAuthConfig;
