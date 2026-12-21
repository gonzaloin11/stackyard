import { NextResponse } from "next/server";
import { firstIssueMessage } from "@/lib/action-state";
import { errorResponse, rateLimitedResponse } from "@/lib/api-response";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { assertProAccess } from "@/lib/db/usage-limits";
import { attachmentDisposition, checkFile } from "@/lib/files";
import { createUploadUrl } from "@/lib/r2";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { buildFileKey } from "@/lib/uploads";
import { PlanLimitError } from "@/lib/usage-limits";
import { uploadRequestSchema } from "@/lib/validations/items";

// Signs a short-lived upload URL for one file or image, bound to the checked size and type. The
// browser PUTs the file straight to R2 (Vercel functions reject bodies over 4.5 MB), then creates
// or saves the item with the key, and the server checks the stored object again before any item
// points at it.
export async function POST(request: Request) {
  const userId = await getSignedInUserId();
  if (!userId) return errorResponse(SIGNED_OUT_MESSAGE, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Request body must be JSON", 400);
  }

  const parsed = uploadRequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse(firstIssueMessage(parsed.error, "Invalid upload"), 400);

  const { type, fileName, fileSize } = parsed.data;
  const check = checkFile(type, { name: fileName, size: fileSize });
  if (!check.ok) return errorResponse(check.error, 400);

  const limit = await checkRateLimit("upload", userId);
  if (!limit.success) return rateLimitedResponse(limit.reset);

  try {
    // Files and images are Pro: a Free user never gets an upload URL
    await assertProAccess(userId);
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
    if (error instanceof PlanLimitError) return errorResponse(error.message, 403);
    console.error("Signing the upload failed", error);
    return errorResponse("Couldn't start the upload. Try again.", 500);
  }
}
