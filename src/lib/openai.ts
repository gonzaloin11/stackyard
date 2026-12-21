import OpenAI from "openai";

// The one model every AI feature uses. gpt-5-nano was shut down on 2026-12-11; gpt-6-luna replaced it.
export const AI_MODEL = "gpt-6-luna";

let client: OpenAI | undefined;

// Created on first use, so importing this module (a build collecting page data) never needs the key.
// The SDK waits 10 minutes by default; 20 s and one retry keep a button click's worst case near 40 s.
export function getOpenAI(): OpenAI {
  if (client) return client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  client = new OpenAI({ apiKey, timeout: 20_000, maxRetries: 1 });
  return client;
}
