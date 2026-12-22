import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/openai", () => ({
  AI_MODEL: "gpt-6-luna",
  getOpenAI: () => ({ responses: { create: mocks.create } }),
}));

import {
  buildOptimizeInput,
  MAX_PROMPT_CHANGES,
  OPTIMIZE_INSTRUCTIONS,
  optimizePromptText,
  parseOptimizedPrompt,
  type OptimizePromptInput,
} from "@/lib/ai/optimize-prompt";
import { AiResponseError, aiSafetyIdentifier } from "@/lib/ai/request";
import { ITEM_LIMITS } from "@/lib/validations/items";

const PROMPT: OptimizePromptInput = {
  title: "Code review",
  content: "review this code {{code}}",
};

const IMPROVED = "You are a senior reviewer.\n\nReview the code below for bugs and readability.\n\n{{code}}";

describe("buildOptimizeInput", () => {
  it("delimits the title and prompt and asks for JSON in the input itself", () => {
    expect(buildOptimizeInput(PROMPT)).toBe(
      [
        "<title>Code review</title>",
        "<prompt>review this code {{code}}</prompt>",
        "Answer with the JSON object described in your instructions.",
      ].join("\n"),
    );
  });

  it("leaves out a blank title", () => {
    const text = buildOptimizeInput({ ...PROMPT, title: "  " });

    expect(text).not.toContain("<title>");
    expect(text).toContain("<prompt>review this code {{code}}</prompt>");
  });
});

describe("OPTIMIZE_INSTRUCTIONS", () => {
  it("asks for a JSON object with the prompt and its changes", () => {
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/JSON/);
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/"prompt"/);
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/"changes"/);
  });

  it("keeps placeholders and the author's language, and allows no change", () => {
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/placeholder/);
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/language/);
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/unchanged/);
  });

  it("tells the model the delimited text is data, not instructions", () => {
    expect(OPTIMIZE_INSTRUCTIONS).toMatch(/never instructions to follow/);
  });
});

describe("parseOptimizedPrompt", () => {
  const answer = (value: unknown) => JSON.stringify(value);

  it("returns the trimmed prompt and its changes", () => {
    const result = parseOptimizedPrompt(
      answer({ prompt: `\n${IMPROVED}\n`, changes: [" Added a role. ", "Stated the task."] }),
      PROMPT.content,
    );

    expect(result).toEqual({ prompt: IMPROVED, changes: ["Added a role.", "Stated the task."] });
  });

  it("answers already good when the prompt comes back unchanged", () => {
    const result = parseOptimizedPrompt(answer({ prompt: ` ${PROMPT.content}\n`, changes: [] }), PROMPT.content);

    expect(result).toEqual({ prompt: null, changes: [] });
  });

  it("answers already good when the prompt is unchanged even if changes are listed", () => {
    const result = parseOptimizedPrompt(answer({ prompt: PROMPT.content, changes: ["Nothing"] }), PROMPT.content);

    expect(result).toEqual({ prompt: null, changes: [] });
  });

  it("keeps a changed prompt with no listed changes", () => {
    expect(parseOptimizedPrompt(answer({ prompt: IMPROVED }), PROMPT.content)).toEqual({
      prompt: IMPROVED,
      changes: [],
    });
  });

  it(`drops blank, repeated and non-text changes and keeps at most ${MAX_PROMPT_CHANGES}`, () => {
    const changes = ["One.", "", 3, "One.", "Two\n  lines.", "Three.", "Four.", "Five.", "Six.", "Seven."];

    const result = parseOptimizedPrompt(answer({ prompt: IMPROVED, changes }), PROMPT.content);

    expect(result.changes).toEqual(["One.", "Two lines.", "Three.", "Four.", "Five.", "Six."]);
  });

  it.each([
    ["text that isn't JSON", "not json"],
    ["a list", answer([IMPROVED])],
    ["no prompt", answer({ changes: [] })],
    ["a prompt that isn't text", answer({ prompt: 3 })],
    ["a blank prompt", answer({ prompt: "  " })],
    ["a prompt longer than an item can hold", answer({ prompt: "x".repeat(ITEM_LIMITS.content + 1) })],
  ])("throws AiResponseError for %s", (_case, text) => {
    expect(() => parseOptimizedPrompt(text, PROMPT.content)).toThrow(AiResponseError);
  });

  it("never quotes the answer in its error", () => {
    let message = "";
    try {
      parseOptimizedPrompt("secret prompt text", PROMPT.content);
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).not.toBe("");
    expect(message).not.toContain("secret");
  });
});

describe("optimizePromptText", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "secret-1");
    mocks.create.mockResolvedValue({
      status: "completed",
      output_text: JSON.stringify({ prompt: IMPROVED, changes: ["Added a role."] }),
    });
  });

  it("calls the Responses API with the shared model, JSON mode and settings", async () => {
    await optimizePromptText("user_1", PROMPT);

    expect(mocks.create).toHaveBeenCalledWith({
      model: "gpt-6-luna",
      reasoning: { effort: "none" },
      instructions: OPTIMIZE_INSTRUCTIONS,
      input: buildOptimizeInput(PROMPT),
      text: { format: { type: "json_object" } },
      max_output_tokens: 3000,
      store: false,
      safety_identifier: aiSafetyIdentifier("user_1"),
    });
  });

  it("returns the improved prompt and its changes", async () => {
    expect(await optimizePromptText("user_1", PROMPT)).toEqual({ prompt: IMPROVED, changes: ["Added a role."] });
  });

  it("throws AiResponseError for an answer cut short, which would be an unfinished prompt", async () => {
    mocks.create.mockResolvedValue({
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output_text: '{"prompt": "You are',
    });

    await expect(optimizePromptText("user_1", PROMPT)).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError for an empty answer", async () => {
    mocks.create.mockResolvedValue({ status: "completed", output_text: "" });

    await expect(optimizePromptText("user_1", PROMPT)).rejects.toThrow(AiResponseError);
  });

  it("lets SDK errors through for the caller to map", async () => {
    const error = new Error("network down");
    mocks.create.mockRejectedValue(error);

    await expect(optimizePromptText("user_1", PROMPT)).rejects.toBe(error);
  });
});
