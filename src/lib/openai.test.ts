import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ OpenAI: vi.fn() }));

vi.mock("openai", () => ({ default: mocks.OpenAI }));

// Fresh module per test: the client is cached at module level
async function loadModule() {
  vi.resetModules();
  return import("@/lib/openai");
}

describe("AI_MODEL", () => {
  it("is gpt-6-luna, the replacement for the shut-down gpt-5-nano", async () => {
    const { AI_MODEL } = await loadModule();

    expect(AI_MODEL).toBe("gpt-6-luna");
  });
});

describe("getOpenAI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.OpenAI.mockImplementation(function (this: Record<string, unknown>, options: unknown) {
      this.options = options;
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws without OPENAI_API_KEY", async () => {
    vi.stubEnv("OPENAI_API_KEY", undefined);
    const { getOpenAI } = await loadModule();

    expect(() => getOpenAI()).toThrow("OPENAI_API_KEY is not set");
    expect(mocks.OpenAI).not.toHaveBeenCalled();
  });

  it("doesn't read the key on import", async () => {
    vi.stubEnv("OPENAI_API_KEY", undefined);

    await expect(loadModule()).resolves.toBeDefined();
  });

  it("creates the client once with a timeout and one retry, and reuses it", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test-123");
    const { getOpenAI } = await loadModule();

    const first = getOpenAI();
    const second = getOpenAI();

    expect(second).toBe(first);
    expect(mocks.OpenAI).toHaveBeenCalledTimes(1);
    expect(mocks.OpenAI).toHaveBeenCalledWith({ apiKey: "sk-test-123", timeout: 20_000, maxRetries: 1 });
  });
});
