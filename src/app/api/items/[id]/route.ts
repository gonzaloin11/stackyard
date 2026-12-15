import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api-response";
import { getItemDetail } from "@/lib/db/items";
import { getSignedInUserId } from "@/lib/session";
import { itemIdSchema } from "@/lib/validations/items";

// The item drawer's data: one of the signed-in user's items with its content and collections
export async function GET(_request: Request, ctx: RouteContext<"/api/items/[id]">) {
  // Read outside the try: params and the session are request data, and Next's prerender
  // bail-out they can throw must not be caught
  const { id } = await ctx.params;
  const userId = await getSignedInUserId();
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
