import { APIConnectionTimeoutError, RateLimitError } from "openai";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  assertProAccess: vi.fn(),
  checkRateLimit: vi.fn(),
  suggestTags: vi.fn(),
  summarizeItem: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/usage-limits", () => ({ assertProAccess: mocks.assertProAccess }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));
vi.mock("@/lib/ai/tags", () => ({ suggestTags: mocks.suggestTags }));
vi.mock("@/lib/ai/summary", () => ({ summarizeItem: mocks.summarizeItem }));

import { generateAutoTags, generateDescription } from "@/actions/ai";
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
