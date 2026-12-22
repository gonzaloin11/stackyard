"use server";

import type { z } from "zod";
import { actionFailure, firstIssueMessage, type ActionState } from "@/lib/action-state";
import { generateCodeExplanation } from "@/lib/ai/explain";
import { OPTIMIZE_CONTENT_LIMIT, optimizePromptText, type OptimizedPrompt } from "@/lib/ai/optimize-prompt";
import { AiInputError, aiErrorDetails, aiErrorMessage } from "@/lib/ai/request";
import { summarizeItem } from "@/lib/ai/summary";
import { suggestTags } from "@/lib/ai/tags";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { getItemDetail, savePromptContent } from "@/lib/db/items";
import { assertProAccess } from "@/lib/db/usage-limits";
import { itemEditFields } from "@/lib/item-fields";
import { checkRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getSignedInUserId } from "@/lib/session";
import { PlanLimitError } from "@/lib/usage-limits";
import type { ItemDetail } from "@/types/items";
import {
  applyOptimizedPromptSchema,
  autoTagInputSchema,
  descriptionInputSchema,
  explainCodeInputSchema,
  optimizePromptInputSchema,
  PROMPT_CHANGED,
  SAVED_ITEM_GONE,
  type SavedItemRequest,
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

// data: an improved version of a saved prompt and what changed; prompt is null when it already looks good
export type OptimizePromptState = AiActionState<OptimizedPrompt>;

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
async function explainSavedCode(userId: string, { itemId }: SavedItemRequest): Promise<string> {
  const item = await getItemDetail(userId, itemId);
  if (!item) throw new AiInputError(SAVED_ITEM_GONE, true);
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

// The whole prompt is sent, since the answer replaces it; counted in characters, as the limit is
const OPTIMIZE_TOO_LONG = `This prompt is too long to optimize. Keep it under ${OPTIMIZE_CONTENT_LIMIT.toLocaleString("en-US")} characters.`;

// The saved text of one of the user's prompts, read here so the request carries only the id
async function optimizeSavedPrompt(userId: string, { itemId }: SavedItemRequest): Promise<OptimizedPrompt> {
  const item = await getItemDetail(userId, itemId);
  if (!item) throw new AiInputError(SAVED_ITEM_GONE, true);
  if (item.type !== "prompt") throw new AiInputError("Only prompts can be optimized.");
  if (!item.content?.trim()) throw new AiInputError("This prompt is empty.");
  if (Array.from(item.content).length > OPTIMIZE_CONTENT_LIMIT) throw new AiInputError(OPTIMIZE_TOO_LONG);

  return optimizePromptText(userId, { title: item.title, content: item.content });
}

// An improved version of a saved prompt for the item drawer. Nothing is saved: the user accepts it,
// and the drawer saves it as an ordinary edit.
export async function optimizePrompt(itemId: unknown): Promise<OptimizePromptState> {
  return runAiRequest({ itemId }, {
    schema: optimizePromptInputSchema,
    failureLabel: "Optimizing a prompt failed",
    call: optimizeSavedPrompt,
  });
}

// data: the saved prompt as the drawer shows it
export type ApplyOptimizedPromptState = ActionState<ItemDetail, { notFound?: boolean }>;

const SAVE_FAILED = "Couldn't save the prompt. Try again.";

// Saves an optimized prompt the user accepted. Only the content is written, and only while the
// prompt is still the version that was optimized; an ordinary write, so no Pro check.
export async function applyOptimizedPrompt(data: unknown): Promise<ApplyOptimizedPromptState> {
  const userId = await getSignedInUserId();
  if (!userId) return actionFailure(SIGNED_OUT_MESSAGE);

  const parsed = applyOptimizedPromptSchema.safeParse(data);
  if (!parsed.success) return actionFailure(firstIssueMessage(parsed.error, SAVE_FAILED));

  const limit = await checkRateLimit("writes", userId);
  if (!limit.success) return actionFailure(rateLimitMessage(limit.reset));

  const { itemId, content, expectedUpdatedAt } = parsed.data;
  try {
    const result = await savePromptContent(userId, itemId, content, expectedUpdatedAt);
    if (result.status === "missing") return actionFailure(SAVED_ITEM_GONE, { notFound: true });
    // Expected when another tab or the edit form saved first: an answer, not a failure to log
    if (result.status === "changed") return actionFailure(PROMPT_CHANGED);
    return { success: true, data: result.item, error: null };
  } catch (error) {
    // The error only: the prompt itself never reaches the logs
    console.error("Saving an optimized prompt failed", error instanceof Error ? error.name : "Unknown error");
    return actionFailure(SAVE_FAILED);
  }
}
