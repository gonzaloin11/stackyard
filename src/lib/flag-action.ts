import { z } from "zod";
import { actionFailure, type ActionState } from "@/lib/action-state";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";

export type FlagKey = "isFavorite" | "isPinned";

export type FlagState<Flag extends FlagKey> = ActionState<
  { id: string } & Record<Flag, boolean>,
  {
    // The row is already gone (deleted elsewhere, or never the user's)
    notFound: boolean;
  }
>;

// One flag on one kind of row: the item's favorite, the collection's favorite, the item's pin
export interface FlagTarget<Flag extends FlagKey> {
  flag: Flag;
  idSchema: z.ZodType<string>;
  // Scoped by userId; false when no row of the user's matched
  save: (userId: string, id: string, value: boolean) => Promise<boolean>;
  notFound: string;
  invalidValue: string;
  saveError: string;
  logMessage: string;
}

const flagValueSchema = z.boolean();

// The body of the favorite and pin actions. The client sends the value it wants, not "flip": a
// double click or a second tab can't invert it.
export async function setFlag<Flag extends FlagKey>(
  target: FlagTarget<Flag>,
  rawId: unknown,
  rawValue: unknown,
): Promise<FlagState<Flag>> {
  const userId = await getSignedInUserId();
  if (!userId) return actionFailure(SIGNED_OUT_MESSAGE, { notFound: false });

  const id = target.idSchema.safeParse(rawId);
  if (!id.success) return actionFailure(target.notFound, { notFound: true });

  const value = flagValueSchema.safeParse(rawValue);
  if (!value.success) return actionFailure(target.invalidValue, { notFound: false });

  const limit = await checkRateLimit("toggles", userId);
  if (!limit.success) return actionFailure(rateLimitMessage(limit.reset), { notFound: false });

  try {
    // Scoped by userId: another user's row answers the same as a missing one
    const saved = await target.save(userId, id.data, value.data);
    if (!saved) return actionFailure(target.notFound, { notFound: true });
    const data = { id: id.data, [target.flag]: value.data } as { id: string } & Record<Flag, boolean>;
    return { success: true, data, error: null, notFound: false };
  } catch (error) {
    console.error(target.logMessage, error);
    return actionFailure(target.saveError, { notFound: false });
  }
}
