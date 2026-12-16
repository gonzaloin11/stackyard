import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getEditorPreferences: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/db/users", () => ({ getEditorPreferences: mocks.getEditorPreferences }));

import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/constants/editor-preferences";
import { loadEditorPreferences } from "@/lib/editor-preferences";

const PREFERENCES = { fontSize: 18, tabSize: 2, wordWrap: true, minimap: true, theme: "github-dark" };

describe("loadEditorPreferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns the signed-in user's preferences", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1" } });
    mocks.getEditorPreferences.mockResolvedValue(PREFERENCES);

    expect(await loadEditorPreferences()).toEqual(PREFERENCES);
    expect(mocks.getEditorPreferences).toHaveBeenCalledWith("user_1");
  });

  it("returns the defaults without querying when signed out, instead of redirecting", async () => {
    mocks.getSession.mockResolvedValue(null);

    expect(await loadEditorPreferences()).toEqual(DEFAULT_EDITOR_PREFERENCES);
    expect(mocks.getEditorPreferences).not.toHaveBeenCalled();
  });

  it("returns the defaults for a session without a user id", async () => {
    mocks.getSession.mockResolvedValue({ user: {} });

    expect(await loadEditorPreferences()).toEqual(DEFAULT_EDITOR_PREFERENCES);
    expect(mocks.getEditorPreferences).not.toHaveBeenCalled();
  });

  it("resolves to the defaults and logs when the query fails, never rejecting", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1" } });
    mocks.getEditorPreferences.mockRejectedValue(new Error("connection lost"));

    await expect(loadEditorPreferences()).resolves.toEqual(DEFAULT_EDITOR_PREFERENCES);
    expect(console.error).toHaveBeenCalledWith("Loading the editor preferences failed", expect.any(Error));
  });

  it("rethrows Next's own control-flow errors instead of swallowing them", async () => {
    const bailOut = Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;replace;/sign-in;307;" });
    mocks.getSession.mockRejectedValue(bailOut);

    await expect(loadEditorPreferences()).rejects.toBe(bailOut);
    expect(console.error).not.toHaveBeenCalled();
  });
});
