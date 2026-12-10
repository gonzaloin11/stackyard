import { getAppUrl } from "@/lib/app-url";
import { sendVerificationEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { generateToken, hashToken, isWellFormedToken } from "@/lib/tokens";

// Prefixed so other token kinds (password reset) can share the VerificationToken table
const IDENTIFIER_PREFIX = "verify-email:";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export type VerifyEmailResult =
  | { status: "verified"; email: string }
  | { status: "expired"; email: string }
  | { status: "invalid" };

const INVALID: VerifyEmailResult = { status: "invalid" };

export function emailVerificationIdentifier(email: string): string {
  return `${IDENTIFIER_PREFIX}${email}`;
}

// Replaces any earlier token for this email, so only the newest link works
export async function createVerificationToken(email: string): Promise<string> {
  const identifier = emailVerificationIdentifier(email);
  const token = generateToken();

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: { identifier, token: hashToken(token), expires: new Date(Date.now() + TOKEN_TTL_MS) },
    }),
  ]);
  return token;
}

export async function verifyEmailToken(token: unknown): Promise<VerifyEmailResult> {
  if (!isWellFormedToken(token)) return INVALID;

  const hashed = hashToken(token);
  const record = await prisma.verificationToken.findUnique({ where: { token: hashed } });
  if (!record?.identifier.startsWith(IDENTIFIER_PREFIX)) return INVALID;

  // Deleting first makes the link single-use: of two clicks at once, only one deletes the row
  const { count } = await prisma.verificationToken.deleteMany({ where: { token: hashed } });
  if (count === 0) return INVALID;

  const email = record.identifier.slice(IDENTIFIER_PREFIX.length);
  if (record.expires < new Date()) return { status: "expired", email };

  const updated = await prisma.user.updateMany({ where: { email }, data: { emailVerified: new Date() } });
  return updated.count > 0 ? { status: "verified", email } : INVALID;
}

// Returns false instead of throwing: a failed send must not fail the caller (e.g. registration),
// because the user can always ask for a new link
export async function sendVerificationLink(email: string): Promise<boolean> {
  try {
    const token = await createVerificationToken(email);
    const url = `${getAppUrl()}/api/auth/verify-email?token=${token}`;
    await sendVerificationEmail(email, url);
    return true;
  } catch (error) {
    console.error("Sending the verification email failed", error);
    return false;
  }
}

// For "send me a new link". Does nothing for unknown, OAuth-only or already verified
// accounts, and at most one email per cooldown, so it can't be used to spam an address.
export async function resendVerificationLink(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { password: true, emailVerified: true },
  });
  if (!user?.password || user.emailVerified) return;

  const latest = await prisma.verificationToken.findFirst({
    where: { identifier: emailVerificationIdentifier(email) },
    select: { expires: true },
  });
  // A token's creation time is its expiry minus the TTL
  if (latest && latest.expires.getTime() - TOKEN_TTL_MS > Date.now() - RESEND_COOLDOWN_MS) return;

  await sendVerificationLink(email);
}
