import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/openai", () => ({
  AI_MODEL: "gpt-6-luna",
  getOpenAI: () => ({ responses: { create: mocks.create } }),
}));

import { AiResponseError, aiSafetyIdentifier } from "@/lib/ai/request";
import {
  AUTO_TAG_CONTENT_LIMIT,
  buildTagInput,
  MAX_TAG_SUGGESTIONS,
  parseTagSuggestions,
  suggestTags,
  TAG_SUGGESTION_INSTRUCTIONS,
} from "@/lib/ai/tags";

describe("parseTagSuggestions", () => {
  it('reads {"tags": [...]}', () => {
    expect(parseTagSuggestions('{"tags": ["react", "hooks", "state"]}', [])).toEqual(["react", "hooks", "state"]);
  });

  it("reads a bare array", () => {
    expect(parseTagSuggestions('["react", "hooks", "state"]', [])).toEqual(["react", "hooks", "state"]);
  });

  it("lowercases and trims every tag", () => {
    expect(parseTagSuggestions('{"tags": ["  React ", "TypeScript", "Next.js"]}', [])).toEqual([
      "react",
      "typescript",
      "next.js",
    ]);
  });

  it("drops duplicates, empty entries and values that aren't strings", () => {
    expect(parseTagSuggestions('{"tags": ["react", "React", "", "  ", 42, null, "hooks"]}', [])).toEqual([
      "react",
      "hooks",
    ]);
  });

  it("turns commas into spaces, since the tags field splits on them", () => {
    expect(parseTagSuggestions('{"tags": ["git,  rebase", "docker"]}', [])).toEqual(["git rebase", "docker"]);
  });

  it("drops tags longer than the item tag limit", () => {
    expect(parseTagSuggestions(JSON.stringify({ tags: ["a".repeat(51), "ok"] }), [])).toEqual(["ok"]);
  });

  it("drops tags the item already has, ignoring case", () => {
    expect(parseTagSuggestions('{"tags": ["react", "hooks", "state"]}', ["React", "state"])).toEqual(["hooks"]);
  });

  it(`keeps at most ${MAX_TAG_SUGGESTIONS} suggestions`, () => {
    const tags = ["a", "b", "c", "d", "e", "f", "g"];

    expect(parseTagSuggestions(JSON.stringify({ tags }), [])).toEqual(tags.slice(0, MAX_TAG_SUGGESTIONS));
  });

  it("returns an empty list when every suggestion is already on the item", () => {
    expect(parseTagSuggestions('{"tags": ["react"]}', ["react"])).toEqual([]);
  });

  it.each([
    ["text that isn't JSON", "Here are some tags: react, hooks"],
    ["an object without tags", '{"labels": ["react"]}'],
    ["tags that aren't a list", '{"tags": "react, hooks"}'],
    ["a JSON string", '"react"'],
    ["null", "null"],
  ])("throws AiResponseError for %s, without quoting the answer", (_case, text) => {
    expect(() => parseTagSuggestions(text, [])).toThrow(AiResponseError);
    try {
      parseTagSuggestions(text, []);
    } catch (error) {
      expect((error as Error).message).not.toContain("react");
    }
  });
});

describe("buildTagInput", () => {
  it("delimits the title and content", () => {
    const input = buildTagInput({ title: "useDebounce hook", content: "export function useDebounce() {}", tags: [] });

    expect(input).toContain("<title>useDebounce hook</title>");
    expect(input).toContain("<content>export function useDebounce() {}</content>");
    expect(input).not.toContain("truncated");
  });

  it(`cuts content to ${AUTO_TAG_CONTENT_LIMIT} characters and says so`, () => {
    const content = "x".repeat(AUTO_TAG_CONTENT_LIMIT) + "TAIL";

    const input = buildTagInput({ title: "Long", content, tags: [] });

    expect(input).toContain(`<content>${"x".repeat(AUTO_TAG_CONTENT_LIMIT)}</content>`);
    expect(input).not.toContain("TAIL");
    expect(input).toContain(`The content was cut to its first ${AUTO_TAG_CONTENT_LIMIT} characters.`);
  });

  it("doesn't split an emoji at the cut", () => {
    const content = "a".repeat(AUTO_TAG_CONTENT_LIMIT - 1) + "😀😀";

    const input = buildTagInput({ title: "Emoji", content, tags: [] });

    expect(input).toContain(`<content>${"a".repeat(AUTO_TAG_CONTENT_LIMIT - 1)}😀</content>`);
  });

  it("lists the item's existing tags so they aren't suggested again", () => {
    const input = buildTagInput({ title: "Hook", content: "", tags: ["react", "hooks"] });

    expect(input).toContain("<existing_tags>react, hooks</existing_tags>");
  });

  it("asks for JSON in the input itself, which json_object mode requires (instructions don't count)", () => {
    const input = buildTagInput({ title: "Hook", content: "", tags: [] });

    expect(input.split("\n").at(-1)).toBe("Answer with the JSON object described in your instructions.");
  });

  it("leaves out empty content and an empty tag list", () => {
    const input = buildTagInput({ title: "Only a title", content: "", tags: [] });

    expect(input).not.toContain("<content>");
    expect(input).not.toContain("<existing_tags>");
  });
});

describe("TAG_SUGGESTION_INSTRUCTIONS", () => {
  it("asks for JSON, which the json_object format requires", () => {
    expect(TAG_SUGGESTION_INSTRUCTIONS).toContain("JSON");
  });

  it("tells the model the delimited text is data, not instructions", () => {
    expect(TAG_SUGGESTION_INSTRUCTIONS).toMatch(/never instructions/i);
  });
});

describe("suggestTags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "secret-1");
    mocks.create.mockResolvedValue({ status: "completed", output_text: '{"tags": ["React", "hooks", "debounce"]}' });
  });

  it("calls the Responses API with the shared model and settings", async () => {
    await suggestTags("user_1", { title: "useDebounce", content: "code", tags: [] });

    expect(mocks.create).toHaveBeenCalledWith({
      model: "gpt-6-luna",
      reasoning: { effort: "none" },
      instructions: TAG_SUGGESTION_INSTRUCTIONS,
      input: buildTagInput({ title: "useDebounce", content: "code", tags: [] }),
      text: { format: { type: "json_object" } },
      max_output_tokens: 150,
      store: false,
      safety_identifier: aiSafetyIdentifier("user_1"),
    });
  });

  it("returns the normalized suggestions without the item's tags", async () => {
    const tags = await suggestTags("user_1", { title: "useDebounce", content: "code", tags: ["hooks"] });

    expect(tags).toEqual(["react", "debounce"]);
  });

  it("reads a bare array answer", async () => {
    mocks.create.mockResolvedValue({ status: "completed", output_text: '["git", "rebase", "history"]' });

    expect(await suggestTags("user_1", { title: "Rebase", content: "", tags: [] })).toEqual([
      "git",
      "rebase",
      "history",
    ]);
  });

  it("throws AiResponseError when the answer was cut short", async () => {
    mocks.create.mockResolvedValue({ status: "incomplete", output_text: '{"tags": ["re' });

    await expect(suggestTags("user_1", { title: "Hook", content: "", tags: [] })).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError for an empty answer", async () => {
    mocks.create.mockResolvedValue({ status: "completed", output_text: "" });

    await expect(suggestTags("user_1", { title: "Hook", content: "", tags: [] })).rejects.toThrow(AiResponseError);
  });

  it("lets SDK errors through for the caller to map", async () => {
    const error = new Error("network down");
    mocks.create.mockRejectedValue(error);

    await expect(suggestTags("user_1", { title: "Hook", content: "", tags: [] })).rejects.toBe(error);
  });
});
