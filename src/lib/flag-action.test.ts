import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  save: vi.fn(),
  // Allows every call unless a test refuses one
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 1, reset: 0 }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
// The real rateLimitMessage; only the check is mocked
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { setFlag, type FlagTarget } from "@/lib/flag-action";
import { rateLimitMessage } from "@/lib/rate-limit";

const ROW_ID = "row_1";

const TARGET: FlagTarget<"isPinned"> = {
  flag: "isPinned",
  idSchema: z.string().regex(/^row_\d+$/),
  save: mocks.save,
  notFound: "This row no longer exists.",
  invalidValue: "Invalid pin value.",
  saveError: "Couldn't update the row. Try again.",
  logMessage: "Updating the row failed",
};

describe("setFlag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.save.mockResolvedValue(true);
  });

  it("refuses a signed-out request before anything else", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(setFlag(TARGET, ROW_ID, true)).resolves.toEqual({
      success: false,
      data: null,
      error: SIGNED_OUT_MESSAGE,
      notFound: false,
    });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("answers a bad id as not found", async () => {
    await expect(setFlag(TARGET, "not an id", true)).resolves.toEqual({
      success: false,
      data: null,
      error: "This row no longer exists.",
      notFound: true,
    });
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("refuses a value that isn't a boolean", async () => {
    await expect(setFlag(TARGET, ROW_ID, "yes")).resolves.toEqual({
      success: false,
      data: null,
      error: "Invalid pin value.",
      notFound: false,
    });
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("refuses a request over the toggles limit before saving", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce({ success: false, remaining: 0, reset: Date.now() + 60_000 });

    const result = await setFlag(TARGET, ROW_ID, true);

    expect(mocks.checkRateLimit).toHaveBeenCalledWith("toggles", "user_1");
    expect(result.error).toBe(rateLimitMessage(Date.now() + 60_000));
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("saves the value and answers with the flag key", async () => {
    await expect(setFlag(TARGET, ROW_ID, false)).resolves.toEqual({
      success: true,
      data: { id: ROW_ID, isPinned: false },
      error: null,
      notFound: false,
    });
    expect(mocks.save).toHaveBeenCalledWith("user_1", ROW_ID, false);
  });

  it("answers not found when the save finds no row", async () => {
    mocks.save.mockResolvedValue(false);

    await expect(setFlag(TARGET, ROW_ID, true)).resolves.toEqual({
      success: false,
      data: null,
      error: "This row no longer exists.",
      notFound: true,
    });
  });

  it("logs a failed save and answers the save error", async () => {
    const error = new Error("database down");
    mocks.save.mockRejectedValue(error);

    await expect(setFlag(TARGET, ROW_ID, true)).resolves.toEqual({
      success: false,
      data: null,
      error: "Couldn't update the row. Try again.",
      notFound: false,
    });
    expect(console.error).toHaveBeenCalledWith("Updating the row failed", error);
  });
});
