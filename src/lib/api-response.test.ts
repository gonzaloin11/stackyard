import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { errorResponse, rateLimitedResponse } from "@/lib/api-response";

describe("errorResponse", () => {
  it("answers { success: false, data: null, error } with the status", async () => {
    const response = errorResponse("Item not found", 404);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ success: false, data: null, error: "Item not found" });
  });

  it("passes extra headers through", () => {
    const response = errorResponse("Slow down", 429, { "Retry-After": "60" });

    expect(response.headers.get("Retry-After")).toBe("60");
  });
});

describe("rateLimitedResponse", () => {
  const NOW = new Date("2026-12-14T12:00:00.000Z").getTime();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("answers 429 with the try-again message and Retry-After in seconds", async () => {
    const response = rateLimitedResponse(NOW + 5 * 60 * 1000);

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("300");
    await expect(response.json()).resolves.toEqual({
      success: false,
      data: null,
      error: "Too many attempts. Please try again in 5 minutes.",
    });
  });
});
