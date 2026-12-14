import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { CredentialsSignin, type User } from "next-auth";
import { isEmailVerificationEnabled } from "@/lib/flags";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { signInSchema } from "@/lib/validations/auth";

export const EMAIL_NOT_VERIFIED_CODE = "email_not_verified";

// A hash of a random string at the real cost, created once. Comparing against it when there is
// no password to check makes unknown and OAuth-only emails take as long as real accounts.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword(randomBytes(16).toString("hex")));

// Auth.js passes the code through to the signIn caller (src/actions/auth.ts)
export class EmailNotVerified extends CredentialsSignin {
  code = EMAIL_NOT_VERIFIED_CODE;
}

// Returns null for every failure so sign-in errors never reveal whether an email exists.
// An unverified account is only reported after the password matches, so it reveals nothing either.
export async function authorizeCredentials(input: unknown): Promise<User | null> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return null;

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, name: true, image: true, password: true, emailVerified: true },
  });
  // OAuth-only users have no password and can't sign in with credentials
  if (!user?.password) {
    await bcrypt.compare(parsed.data.password, await getDummyHash());
    return null;
  }

  const isValid = await bcrypt.compare(parsed.data.password, user.password);
  if (!isValid) return null;

  if (!user.emailVerified && isEmailVerificationEnabled()) throw new EmailNotVerified();

  return { id: user.id, email: user.email, name: user.name, image: user.image };
}
