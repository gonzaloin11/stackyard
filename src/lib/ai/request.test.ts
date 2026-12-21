import { createHmac } from "node:crypto";
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  AuthenticationError,
  BadRequestError,
  InternalServerError,
  RateLimitError,
} from "openai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aiErrorDetails, aiErrorMessage, AiResponseError, aiSafetyIdentifier } from "@/lib/ai/request";

function headers(requestId = "req_123") {
  return new Headers({ "x-request-id": requestId });
}

describe("aiSafetyIdentifier", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is an HMAC-SHA256 of the user id keyed with AUTH_SECRET, never the id itself", () => {
    vi.stubEnv("AUTH_SECRET", "secret-1");

    const identifier = aiSafetyIdentifier("user_1");

    expect(identifier).toBe(createHmac("sha256", "secret-1").update("user_1").digest("hex"));
    expect(identifier).not.toContain("user_1");
  });

  it("gives each user a different identifier", () => {
    vi.stubEnv("AUTH_SECRET", "secret-1");

    expect(aiSafetyIdentifier("user_1")).not.toBe(aiSafetyIdentifier("user_2"));
  });

  it("is undefined without AUTH_SECRET, so no guessable hash is sent", () => {
    vi.stubEnv("AUTH_SECRET", undefined);

    expect(aiSafetyIdentifier("user_1")).toBeUndefined();
  });
});

describe("aiErrorMessage", () => {
  it.each([
    ["a timeout", new APIConnectionTimeoutError(), "The AI service didn't answer. Try again."],
    ["a connection error", new APIConnectionError({}), "The AI service didn't answer. Try again."],
    [
      "an account out of credit",
      new RateLimitError(429, { code: "insufficient_quota" }, "quota", headers()),
      "AI features are unavailable right now.",
    ],
    [
      "a rate limit",
      new RateLimitError(429, { code: "rate_limit_exceeded" }, "slow down", headers()),
      "The AI service is busy. Try again in a minute.",
    ],
    ["a bad request", new BadRequestError(400, {}, "bad", headers()), "Couldn't process this item."],
    ["a bad API key", new AuthenticationError(401, {}, "key", headers()), "AI features are unavailable right now."],
    ["a server error", new InternalServerError(500, {}, "oops", headers()), "The AI service had a problem. Try again."],
    ["an unusable answer", new AiResponseError("not JSON"), "Couldn't generate a suggestion. Try again."],
    ["a missing API key", new Error("OPENAI_API_KEY is not set"), "The AI service had a problem. Try again."],
    ["a non-error value", "boom", "The AI service had a problem. Try again."],
  ])("maps %s to a message for the user", (_case, error, message) => {
    expect(aiErrorMessage(error)).toBe(message);
  });
});

describe("aiErrorDetails", () => {
  it("keeps only the class, status, code and request id of an API error", () => {
    const error = new RateLimitError(429, { code: "rate_limit_exceeded", message: "secret text" }, "slow", headers("req_9"));

    expect(aiErrorDetails(error)).toEqual({
      name: "RateLimitError",
      status: 429,
      code: "rate_limit_exceeded",
      requestId: "req_9",
    });
  });

  it("names a connection error, which has no status", () => {
    expect(aiErrorDetails(new APIConnectionTimeoutError())).toEqual({
      name: "APIConnectionTimeoutError",
      status: undefined,
      code: undefined,
      requestId: undefined,
    });
  });

  it("keeps the name and message of the app's own errors", () => {
    expect(aiErrorDetails(new AiResponseError("The answer wasn't JSON"))).toEqual({
      name: "AiResponseError",
      message: "The answer wasn't JSON",
    });
  });

  it("describes a non-error value by its type only", () => {
    expect(aiErrorDetails("some user text")).toEqual({ name: "string" });
  });

  it("treats a generic APIError like the others", () => {
    const error = new APIError(503, { code: null }, "down", headers("req_5"));

    expect(aiErrorDetails(error)).toMatchObject({ status: 503, requestId: "req_5" });
  });
});
