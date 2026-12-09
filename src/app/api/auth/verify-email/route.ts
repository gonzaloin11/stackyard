import { NextResponse, type NextRequest } from "next/server";
import { verifyEmailToken } from "@/lib/email-verification";

function redirectTo(request: NextRequest, path: string, params: Record<string, string>) {
  const url = new URL(path, request.url);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return NextResponse.redirect(url);
}

// The link in the verification email. Redirects to a page that explains the result.
export async function GET(request: NextRequest) {
  // Read outside the try: reading the query throws Next's prerender bail-out, which must not be caught
  const token = request.nextUrl.searchParams.get("token");
  try {
    const result = await verifyEmailToken(token);
    if (result.status === "verified") return redirectTo(request, "/sign-in", { verified: "1" });
    if (result.status === "expired") {
      return redirectTo(request, "/verify-email", { error: "expired", email: result.email });
    }
    return redirectTo(request, "/verify-email", { error: "invalid" });
  } catch (error) {
    console.error("Email verification failed", error);
    return redirectTo(request, "/verify-email", { error: "failed" });
  }
}
