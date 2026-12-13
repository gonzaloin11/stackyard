import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { attachmentDisposition, checkFile } from "@/lib/files";
import { createUploadUrl } from "@/lib/r2";
import { checkRateLimit, rateLimitMessage, retryAfterSeconds } from "@/lib/rate-limit";
import { buildFileKey } from "@/lib/uploads";
import { uploadRequestSchema } from "@/lib/validations/items";

function errorResponse(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ success: false, data: null, error }, { status, headers });
}

// Signs a short-lived upload URL for one file or image, bound to the checked size and type. The
// browser PUTs the file straight to R2 (Vercel functions reject bodies over 4.5 MB), then creates
// or saves the item with the key, and the server checks the stored object again before any item
// points at it.
export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return errorResponse("Your session has ended. Sign in again.", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be JSON", 400);
  }

  const parsed = uploadRequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message ?? "Invalid upload", 400);

  const { type, fileName, fileSize } = parsed.data;
  const check = checkFile(type, { name: fileName, size: fileSize });
  if (!check.ok) return errorResponse(check.error, 400);

  const limit = await checkRateLimit("upload", userId);
  if (!limit.success) {
    return errorResponse(rateLimitMessage(limit.reset), 429, { "Retry-After": String(retryAfterSeconds(limit.reset)) });
  }

  try {
    const key = buildFileKey(userId, fileName);
    const target = await createUploadUrl({
      key,
      contentType: check.mimeType,
      contentDisposition: attachmentDisposition(fileName),
      contentLength: fileSize,
    });
    return NextResponse.json({
      success: true,
      data: { key, uploadUrl: target.url, headers: target.headers },
      error: null,
    });
  } catch (error) {
    console.error("Signing the upload failed", error);
    return errorResponse("Couldn't start the upload. Try again.", 500);
  }
}
