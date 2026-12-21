import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
  createItem: vi.fn(),
  getItemFile: vi.fn(),
  isFileKeyInUse: vi.fn(),
  verifyUploadedFile: vi.fn(),
  deleteFileQuietly: vi.fn(),
  assertProAccess: vi.fn(),
  // Allows every call unless a test refuses one
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 1, reset: 0 }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({
  updateItem: mocks.updateItem,
  deleteItem: mocks.deleteItem,
  createItem: mocks.createItem,
  getItemFile: mocks.getItemFile,
  isFileKeyInUse: mocks.isFileKeyInUse,
}));
// The real CollectionNotFoundError comes from this module, so its Prisma import is stubbed
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/r2", () => ({ deleteFileQuietly: mocks.deleteFileQuietly }));
vi.mock("@/lib/db/usage-limits", () => ({ assertProAccess: mocks.assertProAccess }));
// The real rateLimitMessage; only the check is mocked
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));
vi.mock("@/lib/uploads", async (importOriginal) => ({
  // The real key check: it is pure, and discardUpload depends on it
  isUserFileKey: (await importOriginal<typeof import("@/lib/uploads")>()).isUserFileKey,
  verifyUploadedFile: mocks.verifyUploadedFile,
}));

import { createItem, deleteItem, discardUpload, updateItem } from "@/actions/items";
import { CollectionNotFoundError } from "@/lib/db/collections";
import { rateLimitMessage } from "@/lib/rate-limit";
import { PlanLimitError } from "@/lib/usage-limits";

const SESSION = { user: { id: "user_1" } };
const VALID = { title: " useDebounce ", description: "", content: "code", tags: ["react"] };
const SAVED = { id: "item_1", title: "useDebounce", tags: ["react"] };
const NEW_KEY = "user_1/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-report.pdf";
const OLD_KEY = "user_1/1c7a3d2f-2e3b-4d4c-8f9a-8b7c6d5e4f3a-old.pdf";
const COLLECTION_GONE = "A collection you picked no longer exists. Pick again.";
const VERIFIED = { key: NEW_KEY, name: "Report.pdf", size: 2048, mimeType: "application/pdf" };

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
    expect(mocks.updateItem).toHaveBeenCalledWith(
      "user_1",
      "item_1",
      {
        title: "useDebounce",
        description: null,
        content: "code",
        language: null,
        url: null,
        tags: ["react"],
      },
      undefined,
    );
    expect(mocks.getItemFile).not.toHaveBeenCalled();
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

  describe("with a replacement file", () => {
    const WITH_FILE = { ...VALID, fileKey: NEW_KEY, fileName: "Report.pdf" };

    beforeEach(() => {
      mocks.getItemFile.mockResolvedValue({ type: "file", fileKey: OLD_KEY });
      mocks.verifyUploadedFile.mockResolvedValue({ ok: true, file: VERIFIED });
      mocks.isFileKeyInUse.mockResolvedValue(false);
    });

    it("checks the upload against the item's type, saves it and deletes the old file", async () => {
      mocks.updateItem.mockResolvedValue(SAVED);

      const result = await updateItem("item_1", WITH_FILE);

      expect(result.success).toBe(true);
      expect(mocks.getItemFile).toHaveBeenCalledWith("user_1", "item_1");
      expect(mocks.verifyUploadedFile).toHaveBeenCalledWith("user_1", "file", NEW_KEY, "Report.pdf");
      expect(mocks.updateItem).toHaveBeenCalledWith(
        "user_1",
        "item_1",
        expect.objectContaining({ fileKey: NEW_KEY }),
        VERIFIED,
      );
      expect(mocks.deleteFileQuietly).toHaveBeenCalledWith(OLD_KEY);
      expect(mocks.deleteFileQuietly).not.toHaveBeenCalledWith(NEW_KEY);
    });

    it("deletes nothing old when the item had no file yet", async () => {
      mocks.getItemFile.mockResolvedValue({ type: "image", fileKey: null });
      mocks.updateItem.mockResolvedValue(SAVED);

      await updateItem("item_1", WITH_FILE);

      expect(mocks.verifyUploadedFile).toHaveBeenCalledWith("user_1", "image", NEW_KEY, "Report.pdf");
      expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
    });

    it("returns the upload error under the file field without saving", async () => {
      mocks.verifyUploadedFile.mockResolvedValue({ ok: false, error: "Files must be 10 MB or smaller" });

      const result = await updateItem("item_1", WITH_FILE);

      expect(result).toEqual({
        success: false,
        data: null,
        error: "Files must be 10 MB or smaller",
        fieldErrors: { file: "Files must be 10 MB or smaller" },
      });
      expect(mocks.updateItem).not.toHaveBeenCalled();
    });

    it("refuses a file for an item whose type can't hold one", async () => {
      mocks.getItemFile.mockResolvedValue({ type: "snippet", fileKey: null });

      const result = await updateItem("item_1", WITH_FILE);

      expect(result.fieldErrors).toEqual({ file: "This item can't hold a file." });
      expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
      expect(mocks.updateItem).not.toHaveBeenCalled();
    });

    it("answers not found when the item is missing or another user's", async () => {
      mocks.getItemFile.mockResolvedValue(null);

      const result = await updateItem("item_2", WITH_FILE);

      expect(result.error).toBe("This item no longer exists.");
      expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
    });

    it("refuses a key another of the user's items already holds", async () => {
      mocks.isFileKeyInUse.mockResolvedValue(true);

      const result = await updateItem("item_1", WITH_FILE);

      expect(result.fieldErrors).toEqual({ file: "Upload the file again." });
      expect(mocks.isFileKeyInUse).toHaveBeenCalledWith("user_1", NEW_KEY);
      expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
      expect(mocks.updateItem).not.toHaveBeenCalled();
    });

    it("keeps both files when the item vanished before saving", async () => {
      mocks.updateItem.mockResolvedValue(null);

      const result = await updateItem("item_1", WITH_FILE);

      expect(result.error).toBe("This item no longer exists.");
      expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
    });

    it("keeps both files when saving fails, so the form can retry with the same upload", async () => {
      mocks.updateItem.mockRejectedValue(new Error("connection lost"));

      const result = await updateItem("item_1", WITH_FILE);

      expect(result.error).toBe("Couldn't save the item. Try again.");
      expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
    });

    it("rejects a key sent without its file name", async () => {
      const result = await updateItem("item_1", { ...VALID, fileKey: NEW_KEY });

      expect(result.fieldErrors).toEqual({ file: "Upload the file again." });
      expect(mocks.getItemFile).not.toHaveBeenCalled();
    });
  });
});

describe("deleteItem action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("deletes the signed-in user's item and returns its id", async () => {
    mocks.deleteItem.mockResolvedValue({ fileKey: null });

    const result = await deleteItem("item_1");

    expect(result).toEqual({ success: true, data: { id: "item_1" }, error: null, notFound: false });
    expect(mocks.deleteItem).toHaveBeenCalledWith("user_1", "item_1");
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("deletes the item's file from R2 after deleting the item", async () => {
    mocks.deleteItem.mockResolvedValue({ fileKey: OLD_KEY });

    const result = await deleteItem("item_1");

    expect(result.success).toBe(true);
    expect(mocks.deleteFileQuietly).toHaveBeenCalledWith(OLD_KEY);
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
    mocks.deleteItem.mockResolvedValue(null);

    const result = await deleteItem("item_2");

    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists.", notFound: true });
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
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
    expect(mocks.createItem).toHaveBeenCalledWith(
      "user_1",
      {
        type: "snippet",
        title: "useDebounce",
        description: null,
        content: "code",
        language: "ts",
        url: "https://x.dev",
        tags: ["react"],
      },
      undefined,
    );
    expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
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
    const result = await createItem({ ...NEW_SNIPPET, type: "widget" });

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
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  describe("files and images", () => {
    const NEW_FILE = { type: "file", title: "Report", tags: [], fileKey: NEW_KEY, fileName: "Report.pdf" };

    beforeEach(() => {
      mocks.verifyUploadedFile.mockResolvedValue({ ok: true, file: VERIFIED });
      mocks.isFileKeyInUse.mockResolvedValue(false);
    });

    it("checks the upload and creates the item with it", async () => {
      mocks.createItem.mockResolvedValue(SAVED);

      const result = await createItem(NEW_FILE);

      expect(result.success).toBe(true);
      expect(mocks.verifyUploadedFile).toHaveBeenCalledWith("user_1", "file", NEW_KEY, "Report.pdf");
      expect(mocks.createItem).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining({ type: "file", fileKey: NEW_KEY }),
        VERIFIED,
      );
    });

    it("requires an upload", async () => {
      const result = await createItem({ type: "image", title: "Logo", tags: [] });

      expect(result.fieldErrors).toEqual({ file: "Upload a file" });
      expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
    });

    it("returns the upload error under the file field without creating", async () => {
      mocks.verifyUploadedFile.mockResolvedValue({ ok: false, error: "The upload didn't finish. Upload the file again." });

      const result = await createItem(NEW_FILE);

      expect(result.fieldErrors).toEqual({ file: "The upload didn't finish. Upload the file again." });
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("keeps the upload when creating fails, so the form can retry with it", async () => {
      mocks.createItem.mockRejectedValue(new Error("connection lost"));

      const result = await createItem(NEW_FILE);

      expect(result.error).toBe("Couldn't create the item. Try again.");
      expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
    });

    it("refuses a key one of the user's items already holds", async () => {
      mocks.isFileKeyInUse.mockResolvedValue(true);

      const result = await createItem(NEW_FILE);

      expect(result.fieldErrors).toEqual({ file: "Upload the file again." });
      expect(mocks.isFileKeyInUse).toHaveBeenCalledWith("user_1", NEW_KEY);
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("ignores an upload sent with a text type", async () => {
      mocks.createItem.mockResolvedValue(SAVED);

      await createItem({ ...NEW_SNIPPET, fileKey: NEW_KEY, fileName: "Report.pdf" });

      expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
      expect(mocks.createItem).toHaveBeenCalledWith("user_1", expect.anything(), undefined);
    });
  });
});

describe("discardUpload action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.isFileKeyInUse.mockResolvedValue(false);
  });

  it("deletes the user's upload when no item uses it", async () => {
    await discardUpload(NEW_KEY);

    expect(mocks.isFileKeyInUse).toHaveBeenCalledWith("user_1", NEW_KEY);
    expect(mocks.deleteFileQuietly).toHaveBeenCalledWith(NEW_KEY);
  });

  it("keeps a file an item points at", async () => {
    mocks.isFileKeyInUse.mockResolvedValue(true);

    await discardUpload(NEW_KEY);

    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("never touches another user's key or a malformed one", async () => {
    for (const key of ["user_2/0b6f2c1e-1d2a-4c3b-9e8f-7a6b5c4d3e2f-report.pdf", "user_1/../user_2/x.pdf", "", 42]) {
      await discardUpload(key as string);
    }

    expect(mocks.isFileKeyInUse).not.toHaveBeenCalled();
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("does nothing without a session", async () => {
    mocks.auth.mockResolvedValue(null);

    await discardUpload(NEW_KEY);

    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });

  it("logs and swallows a database error", async () => {
    mocks.isFileKeyInUse.mockRejectedValue(new Error("connection lost"));

    await expect(discardUpload(NEW_KEY)).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalledWith("Discarding the upload failed", expect.any(Error));
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
  });
});

describe("item actions with collections", () => {
  const NEW_NOTE = { type: "note", title: "Standup", content: "notes", tags: [] };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("passes the deduplicated collection ids to the create", async () => {
    mocks.createItem.mockResolvedValue(SAVED);

    await createItem({ ...NEW_NOTE, collectionIds: ["col_1", "col_2", "col_1"] });

    expect(mocks.createItem).toHaveBeenCalledWith(
      "user_1",
      expect.objectContaining({ collectionIds: ["col_1", "col_2"] }),
      undefined,
    );
  });

  it("passes the collection set to the update", async () => {
    mocks.updateItem.mockResolvedValue(SAVED);

    await updateItem("item_1", { ...VALID, collectionIds: [] });

    expect(mocks.updateItem).toHaveBeenCalledWith(
      "user_1",
      "item_1",
      expect.objectContaining({ collectionIds: [] }),
      undefined,
    );
  });

  it("rejects a malformed collection id under the Collections field without touching the database", async () => {
    const result = await createItem({ ...NEW_NOTE, collectionIds: ["bad id!"] });

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Pick collections from the list",
      fieldErrors: { collectionIds: "Pick collections from the list" },
    });
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("answers a foreign or deleted collection on create with a field error, not a log", async () => {
    mocks.createItem.mockRejectedValue(new CollectionNotFoundError());

    const result = await createItem({ ...NEW_NOTE, collectionIds: ["col_other"] });

    expect(result).toEqual({
      success: false,
      data: null,
      error: COLLECTION_GONE,
      fieldErrors: { collectionIds: COLLECTION_GONE },
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("answers a foreign or deleted collection on update with a field error", async () => {
    mocks.updateItem.mockRejectedValue(new CollectionNotFoundError());

    const result = await updateItem("item_1", { ...VALID, collectionIds: ["col_other"] });

    expect(result).toEqual({
      success: false,
      data: null,
      error: COLLECTION_GONE,
      fieldErrors: { collectionIds: COLLECTION_GONE },
    });
  });
});

describe("item actions with plan limits", () => {
  const ITEMS_LIMIT = new PlanLimitError("items");
  const FILES_LIMIT = new PlanLimitError("files");
  const WITH_FILE = { ...VALID, fileKey: NEW_KEY, fileName: "Report.pdf" };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.assertProAccess.mockResolvedValue(undefined);
    mocks.getItemFile.mockResolvedValue({ type: "file", fileKey: OLD_KEY });
    mocks.verifyUploadedFile.mockResolvedValue({ ok: true, file: VERIFIED });
    mocks.isFileKeyInUse.mockResolvedValue(false);
  });

  it("answers a create over the limit with its message and an upgrade prompt, without logging", async () => {
    mocks.createItem.mockRejectedValue(ITEMS_LIMIT);

    const result = await createItem({ type: "note", title: "Ideas", tags: [] });

    expect(result).toEqual({
      success: false,
      data: null,
      error: ITEMS_LIMIT.message,
      fieldErrors: null,
      upgradeRequired: true,
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("keeps the generic answer when a Serializable create is aborted", async () => {
    mocks.createItem.mockRejectedValue(Object.assign(new Error("write conflict"), { code: "P2034" }));

    const result = await createItem({ type: "note", title: "Ideas", tags: [] });

    expect(result).toEqual({ success: false, data: null, error: "Couldn't create the item. Try again.", fieldErrors: null });
  });

  it("refuses a replacement upload from a Free user before checking the upload", async () => {
    mocks.assertProAccess.mockRejectedValue(FILES_LIMIT);

    const result = await updateItem("item_1", WITH_FILE);

    expect(result).toEqual({
      success: false,
      data: null,
      error: FILES_LIMIT.message,
      fieldErrors: null,
      upgradeRequired: true,
    });
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1");
    expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
    expect(mocks.updateItem).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("lets a Pro user replace the file", async () => {
    mocks.updateItem.mockResolvedValue(SAVED);

    const result = await updateItem("item_1", WITH_FILE);

    expect(result.success).toBe(true);
    expect(mocks.assertProAccess).toHaveBeenCalledWith("user_1");
  });

  it("needs no Pro to edit a file item's text fields", async () => {
    mocks.updateItem.mockResolvedValue(SAVED);

    const result = await updateItem("item_1", VALID);

    expect(result.success).toBe(true);
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
  });
});

describe("item actions with the writes rate limit", () => {
  const REFUSED = { success: false, remaining: 0, reset: Date.now() + 10 * 60_000 };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("refuses a create without touching the database or R2", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await createItem({ ...VALID, type: "file", fileKey: NEW_KEY, fileName: "Report.pdf" });

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), fieldErrors: null });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.isFileKeyInUse).not.toHaveBeenCalled();
    expect(mocks.verifyUploadedFile).not.toHaveBeenCalled();
    expect(mocks.createItem).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses an edit without touching the database or R2", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await updateItem("item_1", { ...VALID, fileKey: NEW_KEY, fileName: "Report.pdf" });

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), fieldErrors: null });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.assertProAccess).not.toHaveBeenCalled();
    expect(mocks.getItemFile).not.toHaveBeenCalled();
    expect(mocks.updateItem).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses a delete without touching the database or R2", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await deleteItem("item_1");

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), notFound: false });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.deleteItem).not.toHaveBeenCalled();
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("checks the limit only after the input is valid", async () => {
    await createItem({ title: "" });

    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });
});

describe("item actions when the file key is already taken", () => {
  const UPLOAD_AGAIN = "Upload the file again.";

  // The P2002 Prisma 7.10.1 with @prisma/adapter-pg raises: the index name, no field list
  function uniqueViolation(table: string, index: string) {
    return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
      code: "P2002",
      clientVersion: "7.10.1",
      meta: { driverAdapterError: { name: "DriverAdapterError", cause: { constraint: { index }, table } } },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.getItemFile.mockResolvedValue({ type: "file", fileKey: OLD_KEY });
    mocks.verifyUploadedFile.mockResolvedValue({ ok: true, file: VERIFIED });
    mocks.isFileKeyInUse.mockResolvedValue(false);
  });

  it("asks for a new upload when a parallel create took the key first", async () => {
    mocks.createItem.mockRejectedValue(uniqueViolation("items", "items_fileKey_key"));

    const result = await createItem({ type: "file", title: "Report", tags: [], fileKey: NEW_KEY, fileName: "Report.pdf" });

    expect(result).toEqual({ success: false, data: null, error: UPLOAD_AGAIN, fieldErrors: { file: UPLOAD_AGAIN } });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("asks for a new upload when a parallel edit took the key first, keeping the old file", async () => {
    mocks.updateItem.mockRejectedValue(uniqueViolation("items", "items_fileKey_key"));

    const result = await updateItem("item_1", { ...VALID, fileKey: NEW_KEY, fileName: "Report.pdf" });

    expect(result).toEqual({ success: false, data: null, error: UPLOAD_AGAIN, fieldErrors: { file: UPLOAD_AGAIN } });
    expect(mocks.deleteFileQuietly).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("keeps the generic create error for a unique violation on another field", async () => {
    const error = uniqueViolation("tags", "tags_userId_name_key");
    mocks.createItem.mockRejectedValue(error);

    const result = await createItem({ ...VALID, type: "snippet" });

    expect(result).toEqual({ success: false, data: null, error: "Couldn't create the item. Try again.", fieldErrors: null });
    expect(console.error).toHaveBeenCalledWith("Creating the item failed", error);
  });

  it("keeps the generic edit error for a unique violation on another field", async () => {
    const error = uniqueViolation("tags", "tags_userId_name_key");
    mocks.updateItem.mockRejectedValue(error);

    const result = await updateItem("item_1", VALID);

    expect(result).toEqual({ success: false, data: null, error: "Couldn't save the item. Try again.", fieldErrors: null });
    expect(console.error).toHaveBeenCalledWith("Updating the item failed", error);
  });
});
