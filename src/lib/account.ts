import bcrypt from "bcryptjs";
import { DEMO_USER_EMAIL } from "@/lib/db/users";
import { emailVerificationIdentifier } from "@/lib/email-verification";
import { hashPassword } from "@/lib/password";
import { passwordResetIdentifier } from "@/lib/password-reset";
import { prisma } from "@/lib/prisma";

// "demo": the seeded demo account is a shared public login, so nobody may lock others out of it
export type ChangePasswordResult = "changed" | "wrong-password" | "no-password" | "demo" | "not-found";
export type DeleteAccountResult = "deleted" | "demo" | "not-found";

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, password: true } });
  if (!user) return "not-found";
  if (user.email === DEMO_USER_EMAIL) return "demo";
  // GitHub-only accounts have no password to change
  if (!user.password) return "no-password";

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) return "wrong-password";

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { password: await hashPassword(newPassword) } }),
    // A reset link requested before the change must not be able to undo it
    prisma.verificationToken.deleteMany({ where: { identifier: passwordResetIdentifier(user.email) } }),
  ]);
  return "changed";
}

export async function deleteUserAccount(userId: string): Promise<DeleteAccountResult> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return "not-found";
  if (user.email === DEMO_USER_EMAIL) return "demo";

  await prisma.$transaction([
    // Tokens link to users by email, not by foreign key, so the cascade misses them
    prisma.verificationToken.deleteMany({
      where: {
        identifier: {
          in: [user.email, emailVerificationIdentifier(user.email), passwordResetIdentifier(user.email)],
        },
      },
    }),
    // Items first: Item -> ItemType is onDelete: Restrict, so the user cascade can't remove
    // custom item types while the user's items still point at them
    prisma.item.deleteMany({ where: { userId } }),
    // Cascades to accounts, sessions, collections, tags and custom item types
    prisma.user.delete({ where: { id: userId } }),
  ]);
  return "deleted";
}
