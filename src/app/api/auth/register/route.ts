import { NextResponse } from "next/server";
import { firstIssueMessage } from "@/lib/action-state";
import { errorResponse, rateLimitedResponse } from "@/lib/api-response";
import { sendVerificationLink } from "@/lib/email-verification";
import { isEmailVerificationEnabled } from "@/lib/flags";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { checkRateLimit, clientIpFrom } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations/auth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be JSON", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(firstIssueMessage(parsed.error, "Invalid input"), 400);
  }

  const limit = await checkRateLimit("register", clientIpFrom(request.headers));
  if (!limit.success) return rateLimitedResponse(limit.reset);

  const { name, email, password } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return errorResponse("An account with this email already exists", 409);

    const user = await prisma.user.create({
      data: { name, email, password: await hashPassword(password) },
      select: { id: true, name: true, email: true },
    });

    // Tells the form whether to send the user to "Check your email" or straight to sign-in
    const verificationRequired = isEmailVerificationEnabled();
    // The account exists either way; if the email fails, the user asks for a new link
    const emailSent = verificationRequired && (await sendVerificationLink(user.email));

    return NextResponse.json(
      { success: true, data: { ...user, verificationRequired, emailSent }, error: null },
      { status: 201 },
    );
  } catch (error) {
    // Two requests for the same email can both pass the check above
    if (isUniqueViolation(error)) {
      return errorResponse("An account with this email already exists", 409);
    }
    console.error("Registration failed", error);
    return errorResponse("Registration failed", 500);
  }
}
