import { APIConnectionTimeoutError, RateLimitError } from "openai";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  assertProAccess: vi.fn(),
  checkRateLimit: vi.fn(),
  suggestTags: vi.fn(),
  summarizeItem: vi.fn(),
  getItemDetail: vi.fn(),
  generateCodeExplanation: vi.fn(),
  optimizePromptText: vi.fn(),
  savePromptContent: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/usage-limits", () => ({ assertProAccess: mocks.assertProAccess }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));
vi.mock("@/lib/ai/tags", () => ({ suggestTags: mocks.suggestTags }));
vi.mock("@/lib/ai/summary", () => ({ summarizeItem: mocks.summarizeItem }));
vi.mock("@/lib/ai/explain", () => ({ generateCodeExplanation: mocks.generateCodeExplanation }));
vi.mock("@/lib/ai/optimize-prompt", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/optimize-prompt")>()),
  optimizePromptText: mocks.optimizePromptText,
}));
vi.mock("@/lib/db/items", () => ({ getItemDetail: mocks.getItemDetail, savePromptContent: mocks.savePromptContent }));

import { applyOptimizedPrompt, explainCode, generateAutoTags, generateDescription, optimizePrompt } from "@/actions/ai";
import { OPTIMIZE_CONTENT_LIMIT } from "@/lib/ai/optimize-prompt";
import { AiResponseError } from "@/lib/ai/request";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { PlanLimitError } from "@/lib/usage-limits";

const INPUT = { title: "useDebounce hook", content: "export function useDebounce() {}", tags: ["react"] };

describe("generateAutoTags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.assertProAccess.mockResolvedValue(undefined);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 19, reset: 0 });
    mocks.suggestTags.mockResolvedValue(["hooks", "debounce", "typescript"]);
  });

  it("returns the suggestions for a Pro user", async () => {
    const result = await generateAutoTags(INPUT);

    expect(result).toEqual({ success: true, data: ["hooks", "debounce", "typescript"], error: null });
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1", "ai");
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user_1");
    expect(mocks.suggestTags).toHaveBeenCalledWith("user_1", INPUT);
  });

  it("passes the validated input, not the raw one", async () => {
    await generateAutoTags({ ...INPUT, title: "  useDebounce hook  ", userId: "someone_else" });

    expect(mocks.suggestTags).toHaveBeenCalledWith("user_1", INPUT);
  });

  it("answers an empty list when the model had nothing new", async () => {
    mocks.suggestTags.mockResolvedValue([]);

    expect(await generateAutoTags(INPUT)).toEqual({ success: true, data: [], error: null });
  });

  it("refuses a signed-out request before anything else", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await generateAutoTags(INPUT);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.suggestTags).not.toHaveBeenCalled();
  });

  it("refuses invalid input without checking the plan or calling the model", async () => {
    const result = await generateAutoTags({ title: "", content: "" });

    expect(result).toEqual({ success: false, data: null, error: "Add a title or content first." });
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.suggestTags).not.toHaveBeenCalled();
  });

  it("refuses a Free user with an upgrade prompt, without logging or calling the model", async () => {
    mocks.assertProAccess.mockRejectedValue(new PlanLimitError("ai"));

    const result = await generateAutoTags(INPUT);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "AI features are part of Pro. Upgrade to Pro to use them.",
      upgradeRequired: true,
    });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.suggestTags).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses a rate-limited user without calling the model", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 30 * 60_000 });

    const result = await generateAutoTags(INPUT);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/^Too many attempts\. Please try again in (29|30) minutes\.$/);
    expect(mocks.suggestTags).not.toHaveBeenCalled();
  });

  it.each([
    ["a timeout", new APIConnectionTimeoutError(), "The AI service didn't answer. Try again."],
    [
      "OpenAI's rate limit",
      new RateLimitError(429, { code: "rate_limit_exceeded" }, "slow", new Headers()),
      "The AI service is busy. Try again in a minute.",
    ],
    ["an unusable answer", new AiResponseError("not JSON"), "Couldn't generate a suggestion. Try again."],
    ["a missing API key", new Error("OPENAI_API_KEY is not set"), "The AI service had a problem. Try again."],
  ])("answers %s with a message and logs it without the content", async (_case, error, message) => {
    mocks.suggestTags.mockRejectedValue(error);

    const result = await generateAutoTags(INPUT);

    expect(result).toEqual({ success: false, data: null, error: message });
    expect(console.error).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls[0]);
    expect(logged).not.toContain(INPUT.content);
    expect(logged).not.toContain(INPUT.title);
  });

  it("answers a failed plan check as a service error", async () => {
    mocks.assertProAccess.mockRejectedValue(new Error("database down"));

    const result = await generateAutoTags(INPUT);

    expect(result).toEqual({ success: false, data: null, error: "The AI service had a problem. Try again." });
    expect(mocks.suggestTags).not.toHaveBeenCalled();
  });
});

const ITEM = {
  type: "command",
  title: "Undo last commit",
  content: "git reset --soft HEAD~1",
  url: "",
  fileName: "",
  language: "bash",
};
const SUMMARY = "Undoes the last commit but keeps its changes staged.";

describe("generateDescription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.assertProAccess.mockResolvedValue(undefined);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 19, reset: 0 });
    mocks.summarizeItem.mockResolvedValue(SUMMARY);
  });

  it("returns the summary for a Pro user", async () => {
    const result = await generateDescription(ITEM);

    expect(result).toEqual({ success: true, data: SUMMARY, error: null });
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1", "ai");
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user_1");
    expect(mocks.summarizeItem).toHaveBeenCalledWith("user_1", ITEM);
  });

  it("passes the validated input, not the raw one", async () => {
    await generateDescription({ ...ITEM, title: "  Undo last commit ", userId: "someone_else" });

    expect(mocks.summarizeItem).toHaveBeenCalledWith("user_1", ITEM);
  });

  it("summarizes a link from its URL", async () => {
    await generateDescription({ type: "link", title: "", url: "https://lucide.dev/icons/" });

    expect(mocks.summarizeItem).toHaveBeenCalledWith("user_1", {
      type: "link",
      title: "",
      content: "",
      url: "https://lucide.dev/icons/",
      fileName: "",
      language: "",
    });
  });

  it("refuses a signed-out request before anything else", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await generateDescription(ITEM);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.summarizeItem).not.toHaveBeenCalled();
  });

  it("refuses an item with nothing to summarize without checking the plan or calling the model", async () => {
    const result = await generateDescription({ type: "note", title: " ", content: "" });

    expect(result).toEqual({ success: false, data: null, error: "Add a title or content first." });
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.summarizeItem).not.toHaveBeenCalled();
  });

  it("refuses a Free user with an upgrade prompt, without logging or calling the model", async () => {
    mocks.assertProAccess.mockRejectedValue(new PlanLimitError("ai"));

    const result = await generateDescription(ITEM);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "AI features are part of Pro. Upgrade to Pro to use them.",
      upgradeRequired: true,
    });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.summarizeItem).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses a rate-limited user without calling the model", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 30 * 60_000 });

    const result = await generateDescription(ITEM);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/^Too many attempts\. Please try again in (29|30) minutes\.$/);
    expect(mocks.summarizeItem).not.toHaveBeenCalled();
  });

  it.each([
    ["a timeout", new APIConnectionTimeoutError(), "The AI service didn't answer. Try again."],
    ["an unusable answer", new AiResponseError("empty"), "Couldn't generate a suggestion. Try again."],
  ])("answers %s with a message and logs it without the content", async (_case, error, message) => {
    mocks.summarizeItem.mockRejectedValue(error);

    const result = await generateDescription(ITEM);

    expect(result).toEqual({ success: false, data: null, error: message });
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith("Generating a description failed", expect.any(Object));
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls[0]);
    expect(logged).not.toContain(ITEM.content);
    expect(logged).not.toContain(ITEM.title);
  });
});

const ITEM_ID = "cm0snippet0000000000000001";
const SAVED_SNIPPET = {
  id: ITEM_ID,
  type: "snippet",
  title: "useDebounce hook",
  content: "export function useDebounce() {}",
  language: "typescript",
};
const EXPLANATION = "Delays a value until it stops changing.";
const GONE = "This item no longer exists.";

describe("explainCode", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.assertProAccess.mockResolvedValue(undefined);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 19, reset: 0 });
    mocks.getItemDetail.mockResolvedValue(SAVED_SNIPPET);
    mocks.generateCodeExplanation.mockResolvedValue(EXPLANATION);
  });

  it("explains the saved code of the user's own snippet", async () => {
    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({ success: true, data: EXPLANATION, error: null });
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1", "ai");
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user_1");
    expect(mocks.getItemDetail).toHaveBeenCalledWith("user_1", ITEM_ID);
    expect(mocks.generateCodeExplanation).toHaveBeenCalledWith("user_1", {
      type: "snippet",
      title: "useDebounce hook",
      language: "typescript",
      content: "export function useDebounce() {}",
    });
  });

  it("explains a command without a language", async () => {
    mocks.getItemDetail.mockResolvedValue({ ...SAVED_SNIPPET, type: "command", language: null, content: "ls -la" });

    await explainCode(ITEM_ID);

    expect(mocks.generateCodeExplanation).toHaveBeenCalledWith("user_1", {
      type: "command",
      title: "useDebounce hook",
      language: null,
      content: "ls -la",
    });
  });

  it("refuses a signed-out request before anything else", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
  });

  it.each([["a malformed id", "not an id!"], ["a missing id", undefined], ["an object", { id: ITEM_ID }]])(
    "refuses %s without checking the plan or reading the item",
    async (_case, id) => {
      const result = await explainCode(id);

      expect(result).toEqual({ success: false, data: null, error: GONE });
      expect(mocks.assertProAccess).not.toHaveBeenCalled();
      expect(mocks.getItemDetail).not.toHaveBeenCalled();
    },
  );

  it("answers not found for a missing item or another user's, without calling the model or logging", async () => {
    mocks.getItemDetail.mockResolvedValue(null);

    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({ success: false, data: null, error: GONE, notFound: true });
    expect(mocks.generateCodeExplanation).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each(["note", "prompt", "link", "file", "image", null])(
    "refuses a %s item without calling the model",
    async (type) => {
      mocks.getItemDetail.mockResolvedValue({ ...SAVED_SNIPPET, type });

      const result = await explainCode(ITEM_ID);

      expect(result).toEqual({ success: false, data: null, error: "Only snippets and commands can be explained." });
      expect(mocks.generateCodeExplanation).not.toHaveBeenCalled();
      expect(console.error).not.toHaveBeenCalled();
    },
  );

  it.each([null, "", "  \n  "])("refuses a snippet whose content is %j", async (content) => {
    mocks.getItemDetail.mockResolvedValue({ ...SAVED_SNIPPET, content });

    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({ success: false, data: null, error: "This item has no code to explain." });
    expect(mocks.generateCodeExplanation).not.toHaveBeenCalled();
  });

  it("refuses a Free user with an upgrade prompt, without reading the item or logging", async () => {
    mocks.assertProAccess.mockRejectedValue(new PlanLimitError("ai"));

    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "AI features are part of Pro. Upgrade to Pro to use them.",
      upgradeRequired: true,
    });
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses a rate-limited user without reading the item or calling the model", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 30 * 60_000 });

    const result = await explainCode(ITEM_ID);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/^Too many attempts\. Please try again in (29|30) minutes\.$/);
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
    expect(mocks.generateCodeExplanation).not.toHaveBeenCalled();
  });

  it.each([
    ["a timeout", new APIConnectionTimeoutError(), "The AI service didn't answer. Try again."],
    ["an unusable answer", new AiResponseError("empty"), "Couldn't generate a suggestion. Try again."],
  ])("answers %s with a message and logs it without the code", async (_case, error, message) => {
    mocks.generateCodeExplanation.mockRejectedValue(error);

    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({ success: false, data: null, error: message });
    expect(console.error).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls[0]);
    expect(logged).toContain("Explaining code failed");
    expect(logged).not.toContain(SAVED_SNIPPET.content);
    expect(logged).not.toContain(SAVED_SNIPPET.title);
  });

  it("answers a failed item read as a service error", async () => {
    mocks.getItemDetail.mockRejectedValue(new Error("database down"));

    const result = await explainCode(ITEM_ID);

    expect(result).toEqual({ success: false, data: null, error: "The AI service had a problem. Try again." });
    expect(mocks.generateCodeExplanation).not.toHaveBeenCalled();
  });
});

const PROMPT_ID = "cm0prompt00000000000000001";
const SAVED_PROMPT = {
  id: PROMPT_ID,
  type: "prompt",
  title: "Code review",
  content: "review this code {{code}}",
  language: null,
};
const OPTIMIZED = { prompt: "You are a senior reviewer. Review {{code}}.", changes: ["Added a role."] };

describe("optimizePrompt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.assertProAccess.mockResolvedValue(undefined);
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 19, reset: 0 });
    mocks.getItemDetail.mockResolvedValue(SAVED_PROMPT);
    mocks.optimizePromptText.mockResolvedValue(OPTIMIZED);
  });

  it("optimizes the saved text of the user's own prompt", async () => {
    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({ success: true, data: OPTIMIZED, error: null });
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1", "ai");
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("ai", "user_1");
    expect(mocks.getItemDetail).toHaveBeenCalledWith("user_1", PROMPT_ID);
    expect(mocks.optimizePromptText).toHaveBeenCalledWith("user_1", {
      title: "Code review",
      content: "review this code {{code}}",
    });
  });

  it("answers already good as a success with no prompt", async () => {
    mocks.optimizePromptText.mockResolvedValue({ prompt: null, changes: [] });

    expect(await optimizePrompt(PROMPT_ID)).toEqual({ success: true, data: { prompt: null, changes: [] }, error: null });
  });

  it("refuses a signed-out request before anything else", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
  });

  it.each([["a malformed id", "not an id!"], ["a missing id", undefined], ["an object", { id: PROMPT_ID }]])(
    "refuses %s without checking the plan or reading the item",
    async (_case, id) => {
      const result = await optimizePrompt(id);

      expect(result).toEqual({ success: false, data: null, error: GONE });
      expect(mocks.assertProAccess).not.toHaveBeenCalled();
      expect(mocks.getItemDetail).not.toHaveBeenCalled();
    },
  );

  it("answers not found for a missing item or another user's, without calling the model or logging", async () => {
    mocks.getItemDetail.mockResolvedValue(null);

    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({ success: false, data: null, error: GONE, notFound: true });
    expect(mocks.optimizePromptText).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each(["snippet", "command", "note", "link", "file", "image", null])(
    "refuses a %s item without calling the model",
    async (type) => {
      mocks.getItemDetail.mockResolvedValue({ ...SAVED_PROMPT, type });

      const result = await optimizePrompt(PROMPT_ID);

      expect(result).toEqual({ success: false, data: null, error: "Only prompts can be optimized." });
      expect(mocks.optimizePromptText).not.toHaveBeenCalled();
      expect(console.error).not.toHaveBeenCalled();
    },
  );

  it.each([null, "", "  \n  "])("refuses a prompt whose content is %j", async (content) => {
    mocks.getItemDetail.mockResolvedValue({ ...SAVED_PROMPT, content });

    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({ success: false, data: null, error: "This prompt is empty." });
    expect(mocks.optimizePromptText).not.toHaveBeenCalled();
  });

  it(`refuses a prompt longer than ${OPTIMIZE_CONTENT_LIMIT} characters without calling the model`, async () => {
    mocks.getItemDetail.mockResolvedValue({ ...SAVED_PROMPT, content: "x".repeat(OPTIMIZE_CONTENT_LIMIT + 1) });

    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "This prompt is too long to optimize. Keep it under 6,000 characters.",
    });
    expect(mocks.optimizePromptText).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it(`optimizes a prompt of exactly ${OPTIMIZE_CONTENT_LIMIT} characters`, async () => {
    mocks.getItemDetail.mockResolvedValue({ ...SAVED_PROMPT, content: "é".repeat(OPTIMIZE_CONTENT_LIMIT) });

    expect((await optimizePrompt(PROMPT_ID)).success).toBe(true);
  });

  it("counts the limit in characters, not UTF-16 units, so emoji don't count twice", async () => {
    mocks.getItemDetail.mockResolvedValue({ ...SAVED_PROMPT, content: "🚀".repeat(OPTIMIZE_CONTENT_LIMIT) });

    expect((await optimizePrompt(PROMPT_ID)).success).toBe(true);
    expect(mocks.optimizePromptText).toHaveBeenCalledTimes(1);
  });

  it("refuses a Free user with an upgrade prompt, without reading the item or logging", async () => {
    mocks.assertProAccess.mockRejectedValue(new PlanLimitError("ai"));

    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "AI features are part of Pro. Upgrade to Pro to use them.",
      upgradeRequired: true,
    });
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses a rate-limited user without reading the item or calling the model", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 30 * 60_000 });

    const result = await optimizePrompt(PROMPT_ID);

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/^Too many attempts\. Please try again in (29|30) minutes\.$/);
    expect(mocks.getItemDetail).not.toHaveBeenCalled();
    expect(mocks.optimizePromptText).not.toHaveBeenCalled();
  });

  it.each([
    ["a rate limit at OpenAI", new RateLimitError(429, undefined, undefined, new Headers()), "The AI service is busy. Try again in a minute."],
    ["an unusable answer", new AiResponseError("not json"), "Couldn't generate a suggestion. Try again."],
  ])("answers %s with a message and logs it without the prompt", async (_case, error, message) => {
    mocks.optimizePromptText.mockRejectedValue(error);

    const result = await optimizePrompt(PROMPT_ID);

    expect(result).toEqual({ success: false, data: null, error: message });
    expect(console.error).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls[0]);
    expect(logged).toContain("Optimizing a prompt failed");
    expect(logged).not.toContain(SAVED_PROMPT.content);
    expect(logged).not.toContain(SAVED_PROMPT.title);
  });
});

const LOADED_AT = new Date("2026-12-10T12:00:00.000Z");
const SAVED_ITEM = { ...SAVED_PROMPT, content: OPTIMIZED.prompt, updatedAt: new Date("2026-12-21T20:00:00.000Z") };
const APPLY = { itemId: PROMPT_ID, content: OPTIMIZED.prompt, expectedUpdatedAt: LOADED_AT };
const CHANGED = "This prompt changed since it was optimized. Optimize again.";

describe("applyOptimizedPrompt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 119, reset: 0 });
    mocks.savePromptContent.mockResolvedValue({ status: "saved", item: SAVED_ITEM });
  });

  it("saves only the content, against the version that was optimized, and returns the item", async () => {
    const result = await applyOptimizedPrompt(APPLY);

    expect(result).toEqual({ success: true, data: SAVED_ITEM, error: null });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.savePromptContent).toHaveBeenCalledWith("user_1", PROMPT_ID, OPTIMIZED.prompt, LOADED_AT);
  });

  it("accepts the version time as an ISO string", async () => {
    await applyOptimizedPrompt({ ...APPLY, expectedUpdatedAt: LOADED_AT.toISOString() });

    expect(mocks.savePromptContent).toHaveBeenCalledWith("user_1", PROMPT_ID, OPTIMIZED.prompt, LOADED_AT);
  });

  it("is not an AI call: no Pro check", async () => {
    await applyOptimizedPrompt(APPLY);

    expect(mocks.assertProAccess).not.toHaveBeenCalled();
  });

  it("refuses a signed-out request before anything else", async () => {
    mocks.auth.mockResolvedValue(null);

    expect(await applyOptimizedPrompt(APPLY)).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.savePromptContent).not.toHaveBeenCalled();
  });

  it.each([
    ["a malformed id", { ...APPLY, itemId: "not an id!" }, GONE],
    ["a blank prompt", { ...APPLY, content: "  \n " }, "The improved prompt is empty."],
    ["a prompt longer than an item can hold", { ...APPLY, content: "x".repeat(100_001) }, "The improved prompt is too long."],
    ["a missing version time", { itemId: PROMPT_ID, content: "x" }, CHANGED],
    ["a version time that isn't a date", { ...APPLY, expectedUpdatedAt: "yesterday" }, CHANGED],
  ])("refuses %s without saving", async (_case, data, message) => {
    const result = await applyOptimizedPrompt(data);

    expect(result).toEqual({ success: false, data: null, error: message });
    expect(mocks.savePromptContent).not.toHaveBeenCalled();
  });

  it("refuses a rate-limited user without saving", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 10 * 60_000 });

    const result = await applyOptimizedPrompt(APPLY);

    expect(result.error).toMatch(/^Too many attempts/);
    expect(mocks.savePromptContent).not.toHaveBeenCalled();
  });

  it("answers a prompt edited since it was optimized without overwriting it or logging", async () => {
    mocks.savePromptContent.mockResolvedValue({ status: "changed" });

    expect(await applyOptimizedPrompt(APPLY)).toEqual({ success: false, data: null, error: CHANGED });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("answers not found for a prompt that is gone or another user's", async () => {
    mocks.savePromptContent.mockResolvedValue({ status: "missing" });

    expect(await applyOptimizedPrompt(APPLY)).toEqual({ success: false, data: null, error: GONE, notFound: true });
  });

  it("answers a database failure with a message and logs it without the prompt", async () => {
    mocks.savePromptContent.mockRejectedValue(new Error("database down"));

    const result = await applyOptimizedPrompt(APPLY);

    expect(result).toEqual({ success: false, data: null, error: "Couldn't save the prompt. Try again." });
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls[0])).not.toContain(OPTIMIZED.prompt);
  });
});
