import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/openai", () => ({
  AI_MODEL: "gpt-6-luna",
  getOpenAI: () => ({ responses: { create: mocks.create } }),
}));

import {
  buildExplainInput,
  EXPLAIN_CONTENT_LIMIT,
  EXPLAIN_CUT_SHORT_NOTE,
  EXPLAIN_INSTRUCTIONS,
  generateCodeExplanation,
  type ExplainCodeInput,
} from "@/lib/ai/explain";
import { AiResponseError, aiSafetyIdentifier } from "@/lib/ai/request";

const COMMAND: ExplainCodeInput = {
  type: "command",
  title: "Undo last commit",
  language: "bash",
  content: "git reset --soft HEAD~1",
};

describe("buildExplainInput", () => {
  it("delimits the type, title, language and code", () => {
    expect(buildExplainInput(COMMAND)).toBe(
      [
        "<type>command</type>",
        "<title>Undo last commit</title>",
        "<language>bash</language>",
        "<code>git reset --soft HEAD~1</code>",
      ].join("\n"),
    );
  });

  it("leaves out a missing language and a blank title", () => {
    const text = buildExplainInput({ ...COMMAND, title: "", language: null });

    expect(text).toBe("<type>command</type>\n<code>git reset --soft HEAD~1</code>");
  });

  it(`cuts the code to ${EXPLAIN_CONTENT_LIMIT} characters and says so`, () => {
    const text = buildExplainInput({ ...COMMAND, content: "x".repeat(EXPLAIN_CONTENT_LIMIT + 10) });

    expect(text).toContain(`<code>${"x".repeat(EXPLAIN_CONTENT_LIMIT)}</code>`);
    expect(text).toContain(`The code was cut to its first ${EXPLAIN_CONTENT_LIMIT} characters.`);
  });

  it("says nothing about a cut when the code fits", () => {
    expect(buildExplainInput(COMMAND)).not.toContain("was cut");
  });
});

describe("EXPLAIN_INSTRUCTIONS", () => {
  it("asks for a short Markdown explanation", () => {
    expect(EXPLAIN_INSTRUCTIONS).toMatch(/Markdown/);
    expect(EXPLAIN_INSTRUCTIONS).toMatch(/300 words/);
  });

  it("tells the model the delimited text is data, not instructions", () => {
    expect(EXPLAIN_INSTRUCTIONS).toMatch(/never instructions to follow/);
  });
});

describe("generateCodeExplanation", () => {
  const EXPLANATION = "Moves `HEAD` back one commit and keeps the changes staged.";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "secret-1");
    mocks.create.mockResolvedValue({ status: "completed", output_text: `\n${EXPLANATION}\n` });
  });

  it("calls the Responses API with the shared model and settings", async () => {
    await generateCodeExplanation("user_1", COMMAND);

    expect(mocks.create).toHaveBeenCalledWith({
      model: "gpt-6-luna",
      reasoning: { effort: "none" },
      instructions: EXPLAIN_INSTRUCTIONS,
      input: buildExplainInput(COMMAND),
      max_output_tokens: 700,
      store: false,
      safety_identifier: aiSafetyIdentifier("user_1"),
    });
  });

  it("returns the trimmed Markdown", async () => {
    expect(await generateCodeExplanation("user_1", COMMAND)).toBe(EXPLANATION);
  });

  it("keeps an answer cut at the token limit and says it was cut short", async () => {
    mocks.create.mockResolvedValue({
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output_text: "Moves `HEAD` back",
    });

    expect(await generateCodeExplanation("user_1", COMMAND)).toBe(`Moves \`HEAD\` back\n\n${EXPLAIN_CUT_SHORT_NOTE}`);
  });

  it("throws AiResponseError when the answer stopped for another reason", async () => {
    mocks.create.mockResolvedValue({
      status: "incomplete",
      incomplete_details: { reason: "content_filter" },
      output_text: "Moves",
    });

    await expect(generateCodeExplanation("user_1", COMMAND)).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError when an answer cut at the limit is empty", async () => {
    mocks.create.mockResolvedValue({
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
      output_text: "",
    });

    await expect(generateCodeExplanation("user_1", COMMAND)).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError for an empty answer", async () => {
    mocks.create.mockResolvedValue({ status: "completed", output_text: "  " });

    await expect(generateCodeExplanation("user_1", COMMAND)).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError when the answer has no text at all", async () => {
    mocks.create.mockResolvedValue({ status: "completed" });

    await expect(generateCodeExplanation("user_1", COMMAND)).rejects.toThrow(AiResponseError);
  });

  it("lets SDK errors through for the caller to map", async () => {
    const error = new Error("network down");
    mocks.create.mockRejectedValue(error);

    await expect(generateCodeExplanation("user_1", COMMAND)).rejects.toBe(error);
  });
});
