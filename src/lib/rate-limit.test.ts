import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  limit: vi.fn(),
  ratelimitOptions: [] as Array<Record<string, unknown>>,
  slidingWindow: vi.fn((attempts: number, window: string) => ({ attempts, window })),
  headers: vi.fn(),
}));

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = mocks.slidingWindow;
    limit = mocks.limit;
    constructor(options: Record<string, unknown>) {
      mocks.ratelimitOptions.push(options);
    }
  },
}));
vi.mock("@upstash/redis", () => ({
  Redis: class {
    constructor(public options: unknown) {}
  },
}));
vi.mock("next/headers", () => ({ headers: mocks.headers }));

const NOW = 1_800_000_000_000;

// The limiters are built once per module load, so each test loads a fresh copy
async function loadModule() {
  vi.resetModules();
  return import("@/lib/rate-limit");
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.ratelimitOptions.length = 0;
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://example.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns success, remaining and reset from Upstash", async () => {
    mocks.limit.mockResolvedValue({ success: true, remaining: 4, reset: NOW, limit: 5, pending: Promise.resolve() });
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("signIn", "1.2.3.4", "a@b.co")).resolves.toEqual({
      success: true,
      remaining: 4,
      reset: NOW,
    });
  });

  it("reports a blocked request", async () => {
    mocks.limit.mockResolvedValue({ success: false, remaining: 0, reset: NOW, limit: 5, pending: Promise.resolve() });
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("register", "1.2.3.4")).resolves.toEqual({
      success: false,
      remaining: 0,
      reset: NOW,
    });
  });

  it("keys Upstash by a hash, so IPs and emails aren't stored in Redis", async () => {
    mocks.limit.mockResolvedValue({ success: true, remaining: 2, reset: NOW });
    const { checkRateLimit } = await loadModule();

    await checkRateLimit("resendVerification", "1.2.3.4", "a@b.co");

    expect(mocks.limit).toHaveBeenCalledWith(sha256("1.2.3.4:a@b.co"));
  });

  it("builds one sliding-window limiter per rule, each under its own prefix", async () => {
    mocks.limit.mockResolvedValue({ success: true, remaining: 0, reset: NOW });
    const { checkRateLimit, RATE_LIMITS } = await loadModule();

    await checkRateLimit("signIn", "ip");

    const names = Object.keys(RATE_LIMITS);
    expect(mocks.ratelimitOptions).toHaveLength(names.length);
    expect(mocks.slidingWindow).toHaveBeenCalledWith(5, "15 m");
    expect(mocks.slidingWindow).toHaveBeenCalledWith(3, "1 h");
    expect(mocks.ratelimitOptions.map((options) => options.prefix)).toEqual(
      names.map((name) => `devstash:ratelimit:${name}`),
    );
  });

  it("matches the limits in the spec", async () => {
    const { RATE_LIMITS } = await loadModule();

    expect(RATE_LIMITS).toEqual({
      signIn: { attempts: 5, window: "15 m" },
      register: { attempts: 3, window: "1 h" },
      forgotPassword: { attempts: 3, window: "1 h" },
      resetPassword: { attempts: 5, window: "15 m" },
      resendVerification: { attempts: 3, window: "15 m" },
      changePassword: { attempts: 5, window: "15 m" },
      deleteAccount: { attempts: 5, window: "15 m" },
      upload: { attempts: 30, window: "15 m" },
      editorPreferences: { attempts: 60, window: "15 m" },
      billing: { attempts: 10, window: "15 m" },
      ai: { attempts: 20, window: "1 h" },
      writes: { attempts: 120, window: "15 m" },
      toggles: { attempts: 300, window: "15 m" },
    });
  });

  it("allows the request and logs when Upstash fails", async () => {
    const error = new Error("Upstash unreachable");
    mocks.limit.mockRejectedValue(error);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("signIn", "1.2.3.4", "a@b.co")).resolves.toEqual({
      success: true,
      remaining: 5,
      reset: 0,
    });
    expect(consoleError).toHaveBeenCalledWith("Rate limit check failed (signIn); allowing the request", error);
  });

  it("warns when the request passes only because Upstash timed out", async () => {
    mocks.limit.mockResolvedValue({ success: true, remaining: 0, reset: 0, limit: 0, reason: "timeout" });
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("signIn", "1.2.3.4", "a@b.co")).resolves.toMatchObject({ success: true });
    expect(consoleWarn).toHaveBeenCalledWith("Rate limit check timed out (signIn); allowing the request");
  });

  it("doesn't warn on a normal answer", async () => {
    mocks.limit.mockResolvedValue({ success: true, remaining: 4, reset: NOW });
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { checkRateLimit } = await loadModule();

    await checkRateLimit("signIn", "1.2.3.4", "a@b.co");

    expect(consoleWarn).not.toHaveBeenCalled();
  });

  it("allows every request and warns once when Upstash isn't configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { checkRateLimit } = await loadModule();

    await expect(checkRateLimit("register", "1.2.3.4")).resolves.toEqual({ success: true, remaining: 3, reset: 0 });
    await checkRateLimit("signIn", "1.2.3.4", "a@b.co");

    expect(mocks.limit).not.toHaveBeenCalled();
    expect(mocks.ratelimitOptions).toHaveLength(0);
    expect(consoleWarn).toHaveBeenCalledTimes(1);
  });
});

describe("rateLimitMessage", () => {
  it("rounds the wait up to whole minutes", async () => {
    const { rateLimitMessage } = await loadModule();

    expect(rateLimitMessage(NOW + 14 * 60_000 + 1, NOW)).toBe("Too many attempts. Please try again in 15 minutes.");
  });

  it("says 1 minute for a short or past reset", async () => {
    const { rateLimitMessage } = await loadModule();

    expect(rateLimitMessage(NOW + 30_000, NOW)).toBe("Too many attempts. Please try again in 1 minute.");
    expect(rateLimitMessage(NOW - 5_000, NOW)).toBe("Too many attempts. Please try again in 1 minute.");
  });
});

describe("retryAfterSeconds", () => {
  it("rounds up to whole seconds, at least 1", async () => {
    const { retryAfterSeconds } = await loadModule();

    expect(retryAfterSeconds(NOW + 1_500, NOW)).toBe(2);
    expect(retryAfterSeconds(NOW - 1_000, NOW)).toBe(1);
  });
});

describe("clientIpFrom", () => {
  it("takes the first x-forwarded-for entry", async () => {
    const { clientIpFrom } = await loadModule();

    expect(clientIpFrom(new Headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1" }))).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, then to a shared bucket", async () => {
    const { clientIpFrom } = await loadModule();

    expect(clientIpFrom(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });

  it("reads the current request's headers in server actions", async () => {
    mocks.headers.mockResolvedValue(new Headers({ "x-forwarded-for": "203.0.113.7" }));
    const { getClientIp } = await loadModule();

    await expect(getClientIp()).resolves.toBe("203.0.113.7");
  });
});
