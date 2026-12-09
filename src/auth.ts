import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import authConfig, { CREDENTIALS_FIELDS } from "@/auth.config";
import { withLowercaseEmail } from "@/lib/auth-adapter";
import { authorizeCredentials } from "@/lib/credentials";
import { prisma } from "@/lib/prisma";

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
});
