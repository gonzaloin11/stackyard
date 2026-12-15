import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getCollectionOptions: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/db/collections", () => ({ getCollectionOptions: mocks.getCollectionOptions }));

import { loadCollectionOptions } from "@/lib/collection-options";

const OPTIONS = [{ id: "col_1", name: "React Patterns", itemCount: 4 }];

describe("loadCollectionOptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("returns the signed-in user's collections", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1" } });
    mocks.getCollectionOptions.mockResolvedValue(OPTIONS);

    expect(await loadCollectionOptions()).toEqual(OPTIONS);
    expect(mocks.getCollectionOptions).toHaveBeenCalledWith("user_1");
  });

  it("returns an empty list without querying when signed out, instead of redirecting", async () => {
    mocks.getSession.mockResolvedValue(null);

    expect(await loadCollectionOptions()).toEqual([]);
    expect(mocks.getCollectionOptions).not.toHaveBeenCalled();
  });

  it("returns an empty list for a session without a user id", async () => {
    mocks.getSession.mockResolvedValue({ user: {} });

    expect(await loadCollectionOptions()).toEqual([]);
    expect(mocks.getCollectionOptions).not.toHaveBeenCalled();
  });

  it("resolves to null and logs when the query fails, never rejecting", async () => {
    mocks.getSession.mockResolvedValue({ user: { id: "user_1" } });
    mocks.getCollectionOptions.mockRejectedValue(new Error("connection lost"));

    await expect(loadCollectionOptions()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalledWith("Loading the collection options failed", expect.any(Error));
  });

  it("resolves to null when reading the session fails", async () => {
    mocks.getSession.mockRejectedValue(new Error("bad token"));

    await expect(loadCollectionOptions()).resolves.toBeNull();
  });

  it("rethrows Next's own control-flow errors instead of swallowing them", async () => {
    const bailOut = Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;replace;/sign-in;307;" });
    mocks.getSession.mockRejectedValue(bailOut);

    await expect(loadCollectionOptions()).rejects.toBe(bailOut);
    expect(console.error).not.toHaveBeenCalled();
  });
});
