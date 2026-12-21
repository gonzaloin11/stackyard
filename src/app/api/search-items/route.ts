import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api-response";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { getSearchItems } from "@/lib/db/items";
import { getSignedInUserId } from "@/lib/session";

// Per user and changed by every save, so never stored by the browser or a proxy
const NO_STORE = { "Cache-Control": "private, no-store" };

// The command palette's items, loaded when it opens. Previews are built on the server, so item
// content never leaves it.
export async function GET() {
  // Read outside the try: the session is request data, and Next's prerender bail-out it can
  // throw must not be caught
  const userId = await getSignedInUserId();
  if (!userId) return errorResponse(SIGNED_OUT_MESSAGE, 401, NO_STORE);

  try {
    const items = await getSearchItems(userId);
    return NextResponse.json({ success: true, data: items, error: null }, { headers: NO_STORE });
  } catch (error) {
    console.error("Loading the search items failed", error);
    return errorResponse("Couldn't load your stash", 500, NO_STORE);
  }
}
