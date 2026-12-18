import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ Stripe: vi.fn() }));

vi.mock("stripe", () => ({ default: mocks.Stripe }));

// Fresh module per test: the client is cached at module level
async function loadModule() {
  vi.resetModules();
  return import("@/lib/stripe");
}

describe("getStripe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.Stripe.mockImplementation(function (this: Record<string, unknown>, key: string) {
      this.key = key;
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws without STRIPE_SECRET_KEY", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", undefined);
    const { getStripe } = await loadModule();

    expect(() => getStripe()).toThrow("STRIPE_SECRET_KEY is not set");
    expect(mocks.Stripe).not.toHaveBeenCalled();
  });

  it("doesn't read the key on import", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", undefined);

    await expect(loadModule()).resolves.toBeDefined();
  });

  it("creates the client once with retries and a timeout, and reuses it", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
    const { getStripe } = await loadModule();

    const first = getStripe();
    const second = getStripe();

    expect(second).toBe(first);
    expect(mocks.Stripe).toHaveBeenCalledTimes(1);
    expect(mocks.Stripe).toHaveBeenCalledWith("sk_test_123", { maxNetworkRetries: 2, timeout: 10_000 });
  });
});
