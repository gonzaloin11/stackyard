import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  saveEditorPreferences: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/users", () => ({ saveEditorPreferences: mocks.saveEditorPreferences }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { updateEditorPreferences } from "@/actions/settings";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const PREFERENCES = { fontSize: 14, tabSize: 4, wordWrap: false, minimap: true, theme: "monokai" };

describe("updateEditorPreferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue({ user: { id: "user_1" } });
    mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 59, reset: 0 });
    mocks.saveEditorPreferences.mockResolvedValue(true);
  });

  it("saves the signed-in user's preferences and returns them", async () => {
    const result = await updateEditorPreferences(PREFERENCES);

    expect(result).toEqual({ success: true, data: PREFERENCES, error: null });
    expect(mocks.saveEditorPreferences).toHaveBeenCalledWith("user_1", PREFERENCES);
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("editorPreferences", "user_1");
  });

  it("drops unknown fields before saving", async () => {
    await updateEditorPreferences({ ...PREFERENCES, userId: "someone_else", isPro: true });

    expect(mocks.saveEditorPreferences).toHaveBeenCalledWith("user_1", PREFERENCES);
  });

  it("refuses a signed-out request without validating or saving", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await updateEditorPreferences(PREFERENCES);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.saveEditorPreferences).not.toHaveBeenCalled();
  });

  it.each([
    ["a font size not in the list", { ...PREFERENCES, fontSize: 15 }, "Pick a font size from the list"],
    ["a tab size not in the list", { ...PREFERENCES, tabSize: 3 }, "Pick a tab size from the list"],
    ["an unknown theme", { ...PREFERENCES, theme: "solarized" }, "Pick a theme from the list"],
    ["word wrap as a string", { ...PREFERENCES, wordWrap: "on" }, "Word wrap must be on or off"],
    ["a missing minimap", { ...PREFERENCES, minimap: undefined }, "Minimap must be on or off"],
  ])("rejects %s without saving", async (_case, data, message) => {
    const result = await updateEditorPreferences(data);

    expect(result).toEqual({ success: false, data: null, error: message });
    expect(mocks.saveEditorPreferences).not.toHaveBeenCalled();
  });

  it("rejects input that isn't an object", async () => {
    const result = await updateEditorPreferences("vs-dark");

    expect(result.success).toBe(false);
    expect(mocks.saveEditorPreferences).not.toHaveBeenCalled();
  });

  it("answers the rate-limit message without saving once the limit is hit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 10 * 60_000 });

    const result = await updateEditorPreferences(PREFERENCES);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Too many attempts. Please try again in 10 minutes.",
    });
    expect(mocks.saveEditorPreferences).not.toHaveBeenCalled();
  });

  it("treats a user deleted meanwhile as signed out", async () => {
    mocks.saveEditorPreferences.mockResolvedValue(false);

    const result = await updateEditorPreferences(PREFERENCES);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
  });

  it("logs a database error and answers a generic message", async () => {
    mocks.saveEditorPreferences.mockRejectedValue(new Error("connection lost"));

    const result = await updateEditorPreferences(PREFERENCES);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Couldn't save your editor preferences. Try again.",
    });
    expect(console.error).toHaveBeenCalledWith("Saving the editor preferences failed", expect.any(Error));
  });
});
