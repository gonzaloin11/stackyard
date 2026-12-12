import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getItemDetail } from "@/lib/db/items";
import { itemIdSchema } from "@/lib/validations/items";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, data: null, error }, { status });
}

// The item drawer's data: one of the signed-in user's items with its content and collections
export async function GET(_request: Request, ctx: RouteContext<"/api/items/[id]">) {
  // Read outside the try: params and the session are request data, and Next's prerender
  // bail-out they can throw must not be caught
  const { id } = await ctx.params;
  const session = await auth();

  const userId = session?.user?.id;
  if (!userId) return errorResponse("Unauthorized", 401);

  const parsed = itemIdSchema.safeParse(id);
  // An id no item can have answers like one the user doesn't own
  if (!parsed.success) return errorResponse("Item not found", 404);

  try {
    const item = await getItemDetail(userId, parsed.data);
    if (!item) return errorResponse("Item not found", 404);
    return NextResponse.json({ success: true, data: item, error: null });
  } catch (error) {
    console.error("Loading item failed", error);
    return errorResponse("Couldn't load the item", 500);
  }
}
