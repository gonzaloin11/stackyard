"use server";

import type { z } from "zod";
import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { generateCodeExplanation } from "@/lib/ai/explain";
import { AiInputError, aiErrorDetails, aiErrorMessage } from "@/lib/ai/request";
import { summarizeItem } from "@/lib/ai/summary";
import { suggestTags } from "@/lib/ai/tags";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { getItemDetail } from "@/lib/db/items";
import { assertProAccess } from "@/lib/db/usage-limits";
import { itemEditFields } from "@/lib/item-fields";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { PlanLimitError } from "@/lib/usage-limits";
import {
  autoTagInputSchema,
  descriptionInputSchema,
  EXPLAIN_ITEM_GONE,
  explainCodeInputSchema,
  type ExplainCodeRequest,
} from "@/lib/validations/ai";

type AiActionState<T> = ActionState<
  T,
  {
    // A Free user asked: the form offers an upgrade
    upgradeRequired?: boolean;
    // The item is gone or isn't the user's
    notFound?: boolean;
  }
>;

// data: new tag suggestions, lowercase; empty when the model had nothing the item doesn't already have
export type GenerateAutoTagsState = AiActionState<string[]>;

// data: a 1-2 sentence description, plain text, within the description limit
export type GenerateDescriptionState = AiActionState<string>;

// data: a Markdown explanation of a saved snippet's or command's code
export type ExplainCodeState = AiActionState<string>;

interface AiRequest<S extends z.ZodType, T> {
  schema: S;
  // Logged with the error metadata when the call fails
  failureLabel: string;
  call: (userId: string, input: z.output<S>) => Promise<T>;
}

// The shared steps of every AI action: the cheap local refusals (session, input, plan, rate limit)
// run before the paid call, and failures answer a fixed message without logging the content.
async function runAiRequest<S extends z.ZodType, T>(
  data: unknown,
  { schema, failureLabel, call }: AiRequest<S, T>,
): Promise<AiActionState<T>> {
  const userId = await getSignedInUserId();
  if (!userId) return actionFailure(SIGNED_OUT_MESSAGE);

  const parsed = schema.safeParse(data);
  if (!parsed.success) return actionFailure(firstIssueMessage(parsed.error, "Couldn't read this item."));

  try {
    await assertProAccess(userId, "ai");

    const limit = await checkRateLimit("ai", userId);
    if (!limit.success) return actionFailure(rateLimitMessage(limit.reset));

    return { success: true, data: await call(userId, parsed.data), error: null };
  } catch (error) {
    // An expected answer for a Free user, not a failure worth logging
    if (error instanceof PlanLimitError) return actionFailure(error.message, { upgradeRequired: true });
    // The item can't be explained: an answer for the user, not a failure worth logging
    if (error instanceof AiInputError) return actionFailure(error.message, error.notFound ? { notFound: true } : undefined);
    // Metadata only: the item's content never reaches the logs
    console.error(failureLabel, aiErrorDetails(error));
    return actionFailure(aiErrorMessage(error));
  }
}

// Tag suggestions for the item forms' current values. Nothing is saved: the user accepts each tag
// into the form, and Save stores them.
export async function generateAutoTags(data: unknown): Promise<GenerateAutoTagsState> {
  return runAiRequest(data, { schema: autoTagInputSchema, failureLabel: "Suggesting tags failed", call: suggestTags });
}

// A description for the item forms' current values, from whatever the type has (content, URL or
// file name). Nothing is saved: the user accepts it into the form, and Save stores it.
export async function generateDescription(data: unknown): Promise<GenerateDescriptionState> {
  return runAiRequest(data, {
    schema: descriptionInputSchema,
    failureLabel: "Generating a description failed",
    call: summarizeItem,
  });
}

// The saved code of one of the user's snippets or commands, read here so the request carries only
// the id. A missing item and another user's answer the same.
async function explainSavedCode(userId: string, { itemId }: ExplainCodeRequest): Promise<string> {
  const item = await getItemDetail(userId, itemId);
  if (!item) throw new AiInputError(EXPLAIN_ITEM_GONE, true);
  if (!item.type || !itemEditFields(item.type).language) {
    throw new AiInputError("Only snippets and commands can be explained.");
  }
  if (!item.content?.trim()) throw new AiInputError("This item has no code to explain.");

  return generateCodeExplanation(userId, {
    type: item.type,
    title: item.title,
    language: item.language,
    content: item.content,
  });
}

// A Markdown explanation for the item drawer. Nothing is saved: each click asks again.
export async function explainCode(itemId: unknown): Promise<ExplainCodeState> {
  return runAiRequest({ itemId }, {
    schema: explainCodeInputSchema,
    failureLabel: "Explaining code failed",
    call: explainSavedCode,
  });
}
