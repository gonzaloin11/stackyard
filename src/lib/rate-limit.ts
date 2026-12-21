import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

interface RateLimitRule {
  attempts: number;
  window: Duration;
}

export const RATE_LIMITS = {
  signIn: { attempts: 5, window: "15 m" },
  register: { attempts: 3, window: "1 h" },
  forgotPassword: { attempts: 3, window: "1 h" },
  resetPassword: { attempts: 5, window: "15 m" },
  resendVerification: { attempts: 3, window: "15 m" },
  changePassword: { attempts: 5, window: "15 m" },
  deleteAccount: { attempts: 5, window: "15 m" },
  // Upload URLs, by user: each one lets the browser store up to 10 MB
  upload: { attempts: 30, window: "15 m" },
  // Editor settings, by user: each change saves at once, so this leaves room for clicking through options
  editorPreferences: { attempts: 60, window: "15 m" },
  // Stripe Checkout and Customer Portal sessions, by user: each click creates a session in Stripe
  billing: { attempts: 10, window: "15 m" },
  // AI requests, by user: each one calls OpenAI, which is billed per token
  ai: { attempts: 20, window: "1 h" },
  // Item and collection creates, edits and deletes, by user: Pro has no item limit, so this bounds
  // a script's writes (each create can also create 20 tags)
  writes: { attempts: 120, window: "15 m" },
  // Favorites and pins, by user: single clicks people make in bursts, kept apart from writes so a
  // burst of stars doesn't use up the room for saving edits
  toggles: { attempts: 300, window: "15 m" },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  // Unix time in ms when the window frees up; 0 when no check ran
  reset: number;
}

const KEY_PREFIX = "devstash:ratelimit";
// Upstash lets the request through when Redis hasn't answered by then
const UPSTASH_TIMEOUT_MS = 1000;

type Limiters = Map<RateLimitName, Ratelimit>;

function createLimiters(): Limiters | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const redis = new Redis({ url, token });
  const names = Object.keys(RATE_LIMITS) as RateLimitName[];
  return new Map(
    names.map((name) => [
      name,
      new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(RATE_LIMITS[name].attempts, RATE_LIMITS[name].window),
        prefix: `${KEY_PREFIX}:${name}`,
        timeout: UPSTASH_TIMEOUT_MS,
      }),
    ]),
  );
}

// undefined until the first check, null when Upstash isn't configured
let limiters: Limiters | null | undefined;

function getLimiter(name: RateLimitName): Ratelimit | null {
  if (limiters === undefined) {
    limiters = createLimiters();
    if (!limiters) {
      console.warn("Rate limiting is off: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is not set");
    }
  }
  return limiters?.get(name) ?? null;
}

function allowed(name: RateLimitName): RateLimitResult {
  return { success: true, remaining: RATE_LIMITS[name].attempts, reset: 0 };
}

// Hashed so Redis never holds IP addresses or emails
function hashKey(keyParts: string[]): string {
  return createHash("sha256").update(keyParts.join(":")).digest("hex");
}

// Fails open: when Upstash is missing or errors, the request is allowed and the problem logged
export async function checkRateLimit(name: RateLimitName, ...keyParts: string[]): Promise<RateLimitResult> {
  const limiter = getLimiter(name);
  if (!limiter) return allowed(name);

  try {
    const { success, remaining, reset, reason } = await limiter.limit(hashKey(keyParts));
    // Upstash resolves (doesn't throw) when it gives up after UPSTASH_TIMEOUT_MS
    if (reason === "timeout") console.warn(`Rate limit check timed out (${name}); allowing the request`);
    return { success, remaining, reset };
  } catch (error) {
    console.error(`Rate limit check failed (${name}); allowing the request`, error);
    return allowed(name);
  }
}

export function rateLimitMessage(reset: number, now = Date.now()): string {
  const minutes = Math.max(1, Math.ceil((reset - now) / 60_000));
  return `Too many attempts. Please try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}

// For the Retry-After header
export function retryAfterSeconds(reset: number, now = Date.now()): number {
  return Math.max(1, Math.ceil((reset - now) / 1000));
}

// On Vercel, x-forwarded-for holds the client IP and can't be set by the client.
// Requests with no IP share one bucket.
export function clientIpFrom(headerList: Pick<Headers, "get">): string {
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headerList.get("x-real-ip")?.trim() || "unknown";
}

// For server actions, which have no Request object
export async function getClientIp(): Promise<string> {
  return clientIpFrom(await headers());
}
