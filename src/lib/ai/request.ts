import { createHmac } from "node:crypto";
import { APIConnectionError, APIError, RateLimitError } from "openai";

// The model answered, but not with something the feature can use (cut short, empty, not JSON).
// Its message never quotes the answer, which is derived from the user's content.
export class AiResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiResponseError";
  }
}

// The item can't be used for the feature (gone, the wrong type, nothing to send). An expected answer
// with a message for the user, not a failure to log.
export class AiInputError extends Error {
  constructor(
    message: string,
    readonly notFound = false,
  ) {
    super(message);
    this.name = "AiInputError";
  }
}

// Cut by code points, so an emoji at the limit isn't split in half
export function truncateText(text: string, limit: number): { text: string; isTruncated: boolean } {
  const characters = Array.from(text);
  if (characters.length <= limit) return { text, isTruncated: false };
  return { text: characters.slice(0, limit).join(""), isTruncated: true };
}

// Sent with each request for OpenAI's abuse monitoring. Keyed with AUTH_SECRET, so it can't be
// reversed by hashing guessed user ids; without the secret nothing is sent.
export function aiSafetyIdentifier(userId: string): string | undefined {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return undefined;
  return createHmac("sha256", secret).update(userId).digest("hex");
}

const SERVICE_PROBLEM = "The AI service had a problem. Try again.";
const UNAVAILABLE = "AI features are unavailable right now.";

// What the user is told. Never the SDK's own message, which can name the model or the account.
export function aiErrorMessage(error: unknown): string {
  // Timeouts are connection errors too
  if (error instanceof APIConnectionError) return "The AI service didn't answer. Try again.";
  if (error instanceof RateLimitError) {
    // The OpenAI account is out of credit or over its budget
    if (error.code === "insufficient_quota") return UNAVAILABLE;
    return "The AI service is busy. Try again in a minute.";
  }
  if (error instanceof APIError) {
    if (error.status === 400) return "Couldn't process this item.";
    if (error.status === 401 || error.status === 403) return UNAVAILABLE;
    return SERVICE_PROBLEM;
  }
  if (error instanceof AiResponseError) return "Couldn't generate a suggestion. Try again.";
  return SERVICE_PROBLEM;
}

// What gets logged: error metadata only, never the prompt, the content or the answer
export function aiErrorDetails(error: unknown): Record<string, unknown> {
  if (error instanceof APIError) {
    // The SDK's errors don't set name, so the class says which one it was
    return {
      name: error.constructor.name,
      status: error.status,
      code: error.code ?? undefined,
      requestId: error.requestID ?? undefined,
    };
  }
  if (error instanceof Error) return { name: error.name, message: error.message };
  return { name: typeof error };
}
