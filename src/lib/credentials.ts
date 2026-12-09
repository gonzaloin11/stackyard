import bcrypt from "bcryptjs";
import type { User } from "next-auth";
import { prisma } from "@/lib/prisma";
import { signInSchema } from "@/lib/validations/auth";

// Returns null for every failure so sign-in errors never reveal whether an email exists
export async function authorizeCredentials(input: unknown): Promise<User | null> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return null;

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, name: true, image: true, password: true },
  });
  // OAuth-only users have no password and can't sign in with credentials
  if (!user?.password) return null;

  const isValid = await bcrypt.compare(parsed.data.password, user.password);
  if (!isValid) return null;

  return { id: user.id, email: user.email, name: user.name, image: user.image };
}
