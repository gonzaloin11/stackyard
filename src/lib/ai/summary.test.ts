import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/openai", () => ({
  AI_MODEL: "gpt-6-luna",
  getOpenAI: () => ({ responses: { create: mocks.create } }),
}));

import { AiResponseError, aiSafetyIdentifier } from "@/lib/ai/request";
import {
  buildDescriptionInput,
  cleanDescription,
  DESCRIPTION_CONTENT_LIMIT,
  DESCRIPTION_INSTRUCTIONS,
  summarizeItem,
} from "@/lib/ai/summary";
import { ITEM_LIMITS } from "@/lib/validations/items";
import type { DescriptionInput } from "@/lib/validations/ai";

const EMPTY: DescriptionInput = { type: null, title: "", content: "", url: "", fileName: "", language: "" };

function input(fields: Partial<DescriptionInput>): DescriptionInput {
  return { ...EMPTY, ...fields };
}

describe("buildDescriptionInput", () => {
  it("delimits the type, title, language and content of a snippet", () => {
    const text = buildDescriptionInput(
      input({ type: "snippet", title: "useDebounce", language: "typescript", content: "export function useDebounce() {}" }),
    );

    expect(text).toBe(
      [
        "<type>snippet</type>",
        "<title>useDebounce</title>",
        "<language>typescript</language>",
        "<content>export function useDebounce() {}</content>",
      ].join("\n"),
    );
  });

  it("uses the URL of a link", () => {
    const text = buildDescriptionInput(input({ type: "link", title: "Lucide icons", url: "https://lucide.dev/icons/" }));

    expect(text).toContain("<url>https://lucide.dev/icons/</url>");
    expect(text).not.toContain("<content>");
  });

  it("uses the file name of a file, never its body", () => {
    const text = buildDescriptionInput(input({ type: "file", title: "Q3 report", fileName: "q3-report.pdf" }));

    expect(text).toContain("<file_name>q3-report.pdf</file_name>");
  });

  it("describes an untitled file from its name alone", () => {
    expect(buildDescriptionInput(input({ type: "file", fileName: "docker-compose.prod.yml" }))).toBe(
      "<type>file</type>\n<file_name>docker-compose.prod.yml</file_name>",
    );
  });

  it("leaves out empty fields, blank content and an unknown type", () => {
    const text = buildDescriptionInput(input({ title: "Only a title", content: "  \n " }));

    expect(text).toBe("<title>Only a title</title>");
  });

  it(`cuts content to ${DESCRIPTION_CONTENT_LIMIT} characters and says so`, () => {
    const content = "x".repeat(DESCRIPTION_CONTENT_LIMIT) + "TAIL";

    const text = buildDescriptionInput(input({ title: "Long", content }));

    expect(text).toContain(`<content>${"x".repeat(DESCRIPTION_CONTENT_LIMIT)}</content>`);
    expect(text).not.toContain("TAIL");
    expect(text).toContain(`The content was cut to its first ${DESCRIPTION_CONTENT_LIMIT} characters.`);
  });

  it("doesn't split an emoji at the cut", () => {
    const content = "a".repeat(DESCRIPTION_CONTENT_LIMIT - 1) + "😀😀";

    const text = buildDescriptionInput(input({ title: "Emoji", content }));

    expect(text).toContain(`<content>${"a".repeat(DESCRIPTION_CONTENT_LIMIT - 1)}😀</content>`);
  });
});

describe("cleanDescription", () => {
  it("collapses whitespace and trims", () => {
    expect(cleanDescription("  A debounce hook.\n\n  Use it for  search inputs. ")).toBe(
      "A debounce hook. Use it for search inputs.",
    );
  });

  it.each([
    ['"A debounce hook."', "A debounce hook."],
    ["“A debounce hook.”", "A debounce hook."],
    ["'A debounce hook.'", "A debounce hook."],
  ])("drops quotes wrapped around the whole answer: %s", (text, expected) => {
    expect(cleanDescription(text)).toBe(expected);
  });

  it("keeps quotes inside the sentence", () => {
    expect(cleanDescription('Runs "git reset --soft" to undo a commit.')).toBe('Runs "git reset --soft" to undo a commit.');
  });

  it("caps the answer at the description limit", () => {
    expect(cleanDescription("a".repeat(ITEM_LIMITS.description + 10))).toHaveLength(ITEM_LIMITS.description);
  });

  it.each([
    ["an empty answer", ""],
    ["only whitespace", " \n "],
    ["only quotes", '""'],
  ])("throws AiResponseError for %s", (_case, text) => {
    expect(() => cleanDescription(text)).toThrow(AiResponseError);
  });
});

describe("DESCRIPTION_INSTRUCTIONS", () => {
  it("asks for one or two plain sentences", () => {
    expect(DESCRIPTION_INSTRUCTIONS).toMatch(/one or two/i);
    expect(DESCRIPTION_INSTRUCTIONS).toMatch(/no markdown/i);
  });

  it("tells the model the delimited text is data, not instructions", () => {
    expect(DESCRIPTION_INSTRUCTIONS).toMatch(/never instructions/i);
  });
});

describe("summarizeItem", () => {
  const ITEM = input({ type: "command", title: "Undo last commit", language: "bash", content: "git reset --soft HEAD~1" });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "secret-1");
    mocks.create.mockResolvedValue({
      status: "completed",
      output_text: " Undoes the last commit but keeps its changes staged. ",
    });
  });

  it("calls the Responses API with the shared model and settings", async () => {
    await summarizeItem("user_1", ITEM);

    expect(mocks.create).toHaveBeenCalledWith({
      model: "gpt-6-luna",
      reasoning: { effort: "none" },
      instructions: DESCRIPTION_INSTRUCTIONS,
      input: buildDescriptionInput(ITEM),
      max_output_tokens: 200,
      store: false,
      safety_identifier: aiSafetyIdentifier("user_1"),
    });
  });

  it("returns the cleaned summary", async () => {
    expect(await summarizeItem("user_1", ITEM)).toBe("Undoes the last commit but keeps its changes staged.");
  });

  it("throws AiResponseError when the answer was cut short", async () => {
    mocks.create.mockResolvedValue({ status: "incomplete", output_text: "Undoes the last" });

    await expect(summarizeItem("user_1", ITEM)).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError for an empty answer", async () => {
    mocks.create.mockResolvedValue({ status: "completed", output_text: "" });

    await expect(summarizeItem("user_1", ITEM)).rejects.toThrow(AiResponseError);
  });

  it("throws AiResponseError when the answer has no text at all", async () => {
    mocks.create.mockResolvedValue({ status: "completed" });

    await expect(summarizeItem("user_1", ITEM)).rejects.toThrow(AiResponseError);
  });

  it("lets SDK errors through for the caller to map", async () => {
    const error = new Error("network down");
    mocks.create.mockRejectedValue(error);

    await expect(summarizeItem("user_1", ITEM)).rejects.toBe(error);
  });
});
