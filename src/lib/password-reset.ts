import { getAppUrl } from "@/lib/app-url";
import { sendPasswordResetEmail } from "@/lib/email";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { generateToken, hashToken, isWellFormedToken } from "@/lib/tokens";

// Shares the VerificationToken table with email verification ("verify-email:")
const IDENTIFIER_PREFIX = "reset-password:";
// Short, because the link alone is enough to take over the account
const TOKEN_TTL_MS = 60 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;

export type ResetTokenStatus = "valid" | "expired" | "invalid";
export type ResetPasswordResult = { status: "reset" } | { status: "expired" } | { status: "invalid" };

interface ResetTokenRecord {
  identifier: string;
  token: string;
  expires: Date;
}

export function passwordResetIdentifier(email: string): string {
  return `${IDENTIFIER_PREFIX}${email}`;
}

// Finds the stored token for a raw token from a link, ignoring other token kinds
async function findResetToken(token: unknown): Promise<ResetTokenRecord | null> {
  if (!isWellFormedToken(token)) return null;
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
    select: { identifier: true, token: true, expires: true },
  });
  return record?.identifier.startsWith(IDENTIFIER_PREFIX) ? record : null;
}

// Replaces any earlier token for this email, so only the newest link works. Returns null when a
// link was issued less than a cooldown ago. Serializable, so two requests at once can't both pass
// the cooldown check and leave two live tokens: Postgres aborts one of them instead.
export async function issuePasswordResetToken(email: string): Promise<string | null> {
  const identifier = passwordResetIdentifier(email);
  const token = generateToken();

  const isIssued = await prisma.$transaction(
    async (tx) => {
      const latest = await tx.verificationToken.findFirst({
        where: { identifier },
        select: { expires: true },
        orderBy: { expires: "desc" },
      });
      // A token's creation time is its expiry minus the TTL
      if (latest && latest.expires.getTime() - TOKEN_TTL_MS > Date.now() - REQUEST_COOLDOWN_MS) return false;

      await tx.verificationToken.deleteMany({ where: { identifier } });
      await tx.verificationToken.create({
        data: { identifier, token: hashToken(token), expires: new Date(Date.now() + TOKEN_TTL_MS) },
      });
      return true;
    },
    { isolationLevel: "Serializable" },
  );
  return isIssued ? token : null;
}

// Does nothing for unknown and OAuth-only accounts, and at most one email per cooldown. Errors
// (a failed send, or the transaction Postgres aborts when two requests race) are logged, not
// thrown: the caller already answered, and the user can ask again.
export async function sendPasswordResetLink(email: string): Promise<void> {
  try {
    const user = await prisma.user.findUnique({ where: { email }, select: { password: true } });
    if (!user?.password) return;

    const token = await issuePasswordResetToken(email);
    if (!token) return;
    await sendPasswordResetEmail(email, `${getAppUrl()}/reset-password?token=${token}`);
  } catch (error) {
    console.error("Sending the password reset email failed", error);
  }
}

// Read-only, for showing the form: opening the link must not use it up, because some
// email scanners open every link before the user does
export async function checkPasswordResetToken(token: unknown): Promise<ResetTokenStatus> {
  const record = await findResetToken(token);
  if (!record) return "invalid";
  return record.expires < new Date() ? "expired" : "valid";
}

export async function resetPasswordWithToken(token: unknown, password: string): Promise<ResetPasswordResult> {
  const record = await findResetToken(token);
  if (!record) return { status: "invalid" };

  // Deleting first makes the link single-use: of two submits at once, only one deletes the row
  const { count } = await prisma.verificationToken.deleteMany({ where: { token: record.token } });
  if (count === 0) return { status: "invalid" };
  if (record.expires < new Date()) return { status: "expired" };

  const email = record.identifier.slice(IDENTIFIER_PREFIX.length);
  const [updated] = await prisma.$transaction([
    prisma.user.updateMany({ where: { email }, data: { password: await hashPassword(password) } }),
    // Opening the emailed link proves the user owns the inbox
    prisma.user.updateMany({ where: { email, emailVerified: null }, data: { emailVerified: new Date() } }),
    // No other reset link for this account stays usable after the password changes
    prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } }),
  ]);
  return updated.count > 0 ? { status: "reset" } : { status: "invalid" };
}
