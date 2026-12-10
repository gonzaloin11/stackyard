import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { sendVerificationLink } from "@/lib/email-verification";
import { isEmailVerificationEnabled } from "@/lib/flags";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, clientIpFrom, rateLimitMessage, retryAfterSeconds } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validations/auth";

function errorResponse(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ success: false, data: null, error }, { status, headers });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be JSON", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message ?? "Invalid input", 400);
  }

  const limit = await checkRateLimit("register", clientIpFrom(request.headers));
  if (!limit.success) {
    return errorResponse(rateLimitMessage(limit.reset), 429, {
      "Retry-After": String(retryAfterSeconds(limit.reset)),
    });
  }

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
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return errorResponse("An account with this email already exists", 409);
    }
    console.error("Registration failed", error);
    return errorResponse("Registration failed", 500);
  }
}
