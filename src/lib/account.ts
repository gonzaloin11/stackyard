import bcrypt from "bcryptjs";
import { endCustomerBilling } from "@/lib/billing";
import { DEMO_USER_EMAIL } from "@/lib/db/users";
import { emailVerificationIdentifier } from "@/lib/email-verification";
import { hashPassword } from "@/lib/password";
import { passwordResetIdentifier } from "@/lib/password-reset";
import { prisma } from "@/lib/prisma";
import { deleteFilesWithPrefix } from "@/lib/r2";
import { userFilePrefix } from "@/lib/uploads";
import type { DeleteAccountConfirmation } from "@/lib/validations/auth";

// "demo": the seeded demo account is a shared public login, so nobody may lock others out of it
export type ChangePasswordResult = "changed" | "wrong-password" | "no-password" | "demo" | "not-found";
// "billing-failed": Stripe couldn't cancel the subscription, so nothing was deleted
export type DeleteAccountResult =
  | "deleted"
  | "wrong-password"
  | "wrong-email"
  | "demo"
  | "not-found"
  | "billing-failed";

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

// A session alone is not enough to delete: whoever holds it must also prove they own the account.
// Credentials accounts give their current password; GitHub-only accounts type their email.
export async function deleteUserAccount(
  userId: string,
  confirmation: DeleteAccountConfirmation,
): Promise<DeleteAccountResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, password: true, stripeCustomerId: true },
  });
  if (!user) return "not-found";
  if (user.email === DEMO_USER_EMAIL) return "demo";

  if (user.password) {
    const isValid = confirmation.password ? await bcrypt.compare(confirmation.password, user.password) : false;
    if (!isValid) return "wrong-password";
  } else if (confirmation.email !== user.email) {
    return "wrong-email";
  }

  // Before any row goes: a deleted account must not keep being charged, nor pay a Checkout left
  // open in another tab. The Stripe customer stays, so its invoices remain for bookkeeping.
  if (user.stripeCustomerId) {
    try {
      await endCustomerBilling(user.stripeCustomerId);
    } catch (error) {
      console.error("Canceling the subscription before deleting the account failed", error);
      return "billing-failed";
    }
  }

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

  // After the rows are gone. By prefix, so uploads no item kept (abandoned forms) go too.
  // A failure leaves orphaned objects, never a half-deleted account.
  try {
    await deleteFilesWithPrefix(userFilePrefix(userId));
  } catch (error) {
    console.error("Deleting the account's files from R2 failed", error);
  }
  return "deleted";
}
