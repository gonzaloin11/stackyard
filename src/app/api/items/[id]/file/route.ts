import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getItemFile } from "@/lib/db/items";
import { createDownloadUrl } from "@/lib/r2";
import { itemIdSchema } from "@/lib/validations/items";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, data: null, error }, { status });
}

// The file of one of the signed-in user's items: checks ownership, then redirects to a
// short-lived R2 URL. A redirect rather than streaming the bytes through, since Vercel caps a
// function's response at 4.5 MB and files go up to 10 MB. Links and <img> tags follow it
// without CORS. Objects are stored with Content-Disposition: attachment, so links download the
// file under its original name and images still render in <img>.
export async function GET(_request: Request, ctx: RouteContext<"/api/items/[id]/file">) {
  // Read outside the try: params and the session are request data, and Next's prerender
  // bail-out they can throw must not be caught
  const { id } = await ctx.params;
  const session = await auth();

  const userId = session?.user?.id;
  if (!userId) return errorResponse("Unauthorized", 401);

  const parsed = itemIdSchema.safeParse(id);
  if (!parsed.success) return errorResponse("File not found", 404);

  try {
    const item = await getItemFile(userId, parsed.data);
    if (!item?.fileKey) return errorResponse("File not found", 404);

    const url = await createDownloadUrl(item.fileKey);
    // The signed URL expires, so neither this answer nor the redirect may be cached
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Loading the file failed", error);
    return errorResponse("Couldn't load the file", 500);
  }
}
