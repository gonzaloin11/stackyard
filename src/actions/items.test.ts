import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
  createItem: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({
  updateItem: mocks.updateItem,
  deleteItem: mocks.deleteItem,
  createItem: mocks.createItem,
}));

import { createItem, deleteItem, updateItem } from "@/actions/items";

const SESSION = { user: { id: "user_1" } };
const VALID = { title: " useDebounce ", description: "", content: "code", tags: ["react"] };
const SAVED = { id: "item_1", title: "useDebounce", tags: ["react"] };

describe("updateItem action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("saves the validated input for the signed-in user and returns the item", async () => {
    mocks.updateItem.mockResolvedValue(SAVED);

    const result = await updateItem("item_1", VALID);

    expect(result).toEqual({ success: true, data: SAVED, error: null, fieldErrors: null });
    expect(mocks.updateItem).toHaveBeenCalledWith("user_1", "item_1", {
      title: "useDebounce",
      description: null,
      content: "code",
      language: null,
      url: null,
      tags: ["react"],
    });
  });

  it("refuses without a session", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await updateItem("item_1", VALID);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Your session has ended. Sign in again.",
      fieldErrors: null,
    });
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("answers not found for a malformed id without touching the database", async () => {
    const result = await updateItem("../etc", VALID);

    expect(result.error).toBe("This item no longer exists.");
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("returns the first error and one message per invalid field", async () => {
    const result = await updateItem("item_1", { ...VALID, title: " ", url: "javascript:alert(1)" });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Title is required");
    expect(result.fieldErrors).toEqual({ title: "Title is required", url: "Enter a valid http or https URL" });
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("rejects a payload that isn't an object", async () => {
    const result = await updateItem("item_1", "title=hacked");

    expect(result.success).toBe(false);
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("answers not found when the item is missing or another user's", async () => {
    mocks.updateItem.mockResolvedValue(null);

    const result = await updateItem("item_2", VALID);

    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists.", fieldErrors: null });
  });

  it("logs and returns a generic error when saving fails", async () => {
    mocks.updateItem.mockRejectedValue(new Error("connection lost"));

    const result = await updateItem("item_1", VALID);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Couldn't save the item. Try again.",
      fieldErrors: null,
    });
    expect(console.error).toHaveBeenCalledWith("Updating the item failed", expect.any(Error));
  });
});

describe("deleteItem action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("deletes the signed-in user's item and returns its id", async () => {
    mocks.deleteItem.mockResolvedValue(true);

    const result = await deleteItem("item_1");

    expect(result).toEqual({ success: true, data: { id: "item_1" }, error: null, notFound: false });
    expect(mocks.deleteItem).toHaveBeenCalledWith("user_1", "item_1");
  });

  it("refuses without a session", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await deleteItem("item_1");

    expect(result).toEqual({ success: false, data: null, error: "Your session has ended. Sign in again.", notFound: false });
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("answers not found for a malformed id without touching the database", async () => {
    const result = await deleteItem("../etc");

    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists.", notFound: true });
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("rejects an id that isn't a string", async () => {
    const result = await deleteItem({ id: "item_1" } as unknown as string);

    expect(result.success).toBe(false);
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("answers not found when the item is missing or another user's", async () => {
    mocks.deleteItem.mockResolvedValue(false);

    const result = await deleteItem("item_2");

    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists.", notFound: true });
  });

  it("logs and returns a generic error when deleting fails", async () => {
    mocks.deleteItem.mockRejectedValue(new Error("connection lost"));

    const result = await deleteItem("item_1");

    expect(result).toEqual({ success: false, data: null, error: "Couldn't delete the item. Try again.", notFound: false });
    expect(console.error).toHaveBeenCalledWith("Deleting the item failed", expect.any(Error));
  });
});

describe("createItem action", () => {
  const NEW_SNIPPET = { type: "snippet", title: " useDebounce ", content: "code", language: "ts", url: "https://x.dev", tags: ["react"] };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("creates the validated item for the signed-in user and returns it", async () => {
    mocks.createItem.mockResolvedValue(SAVED);

    const result = await createItem(NEW_SNIPPET);

    expect(result).toEqual({ success: true, data: SAVED, error: null, fieldErrors: null });
    expect(mocks.createItem).toHaveBeenCalledWith("user_1", {
      type: "snippet",
      title: "useDebounce",
      description: null,
      content: "code",
      language: "ts",
      url: "https://x.dev",
      tags: ["react"],
    });
  });

  it("refuses without a session", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await createItem(NEW_SNIPPET);

    expect(result).toEqual({ success: false, data: null, error: "Your session has ended. Sign in again.", fieldErrors: null });
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input without touching the database", async () => {
    const result = await createItem({ type: "link", title: "", tags: [] });

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Title is required",
      fieldErrors: { title: "Title is required", url: "URL is required" },
    });
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("rejects a type the dialog can't create", async () => {
    const result = await createItem({ ...NEW_SNIPPET, type: "file" });

    expect(result.fieldErrors).toEqual({ type: "Choose a type" });
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("rejects a payload that isn't an object", async () => {
    const result = await createItem("snippet");

    expect(result.success).toBe(false);
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("logs and returns a generic error when creating fails", async () => {
    mocks.createItem.mockRejectedValue(new Error("connection lost"));

    const result = await createItem(NEW_SNIPPET);

    expect(result).toEqual({ success: false, data: null, error: "Couldn't create the item. Try again.", fieldErrors: null });
    expect(console.error).toHaveBeenCalledWith("Creating the item failed", expect.any(Error));
  });
});
