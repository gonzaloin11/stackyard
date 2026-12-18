import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import authConfig, { CREDENTIALS_FIELDS } from "@/auth.config";
import { withLowercaseEmail } from "@/lib/auth-adapter";
import { authorizeCredentials } from "@/lib/credentials";
import { prisma } from "@/lib/prisma";
import { refreshTokenUser } from "@/lib/session-user";

const credentials = Credentials({
  credentials: CREDENTIALS_FIELDS,
  authorize: authorizeCredentials,
});

// Swap the edge-safe Credentials placeholder from auth.config.ts for the real check
const providers = authConfig.providers.map((provider) =>
  typeof provider !== "function" && provider.id === "credentials" ? credentials : provider,
);

// JWT sessions: the proxy can't reach the database, and Credentials sign-in needs them
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: withLowercaseEmail(PrismaAdapter(prisma)),
  session: { strategy: "jwt" },
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,
    // Not in auth.config.ts: the proxy runs that config without a database.
    // On sign-in `user` was just loaded or created, so only later reads are checked; the next
    // request fills isPro.
    jwt: ({ token, user }) => (user ? token : refreshTokenUser(token)),
  },
});
