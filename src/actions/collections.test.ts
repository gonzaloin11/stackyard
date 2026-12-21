import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";
import { rateLimitMessage } from "@/lib/rate-limit";
import { PlanLimitError } from "@/lib/usage-limits";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCollection: vi.fn(),
  updateCollection: vi.fn(),
  deleteCollection: vi.fn(),
  // Allows every call unless a test refuses one
  checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 1, reset: 0 }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/collections", () => ({
  createCollection: mocks.createCollection,
  updateCollection: mocks.updateCollection,
  deleteCollection: mocks.deleteCollection,
}));
// The real rateLimitMessage; only the check is mocked
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));

import { createCollection, deleteCollection, updateCollection } from "@/actions/collections";

const SESSION = { user: { id: "user_1" } };
const CREATED = { id: "col_new", name: "React Patterns" };
const DUPLICATE = "You already have a collection with this name.";
const NOT_FOUND = "This collection no longer exists.";
const COLLECTION_ID = "clx0000000000000000000001";

function uniqueViolation() {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "7.10.1",
  });
}

describe("createCollection action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.createCollection.mockResolvedValue(CREATED);
  });

  it("answers a create over the limit with its message and an upgrade prompt, without logging", async () => {
    const limit = new PlanLimitError("collections");
    mocks.createCollection.mockRejectedValue(limit);

    const result = await createCollection({ name: "React Patterns", description: "" });

    expect(result).toEqual({ success: false, data: null, error: limit.message, fieldErrors: null, upgradeRequired: true });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("creates the validated collection for the signed-in user", async () => {
    const result = await createCollection({ name: " React Patterns ", description: "" });

    expect(result).toEqual({ success: true, data: CREATED, error: null, fieldErrors: null });
    expect(mocks.createCollection).toHaveBeenCalledWith("user_1", { name: "React Patterns", description: null });
  });

  it("refuses a signed-out request without touching the database", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE, fieldErrors: null });
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("returns a field error for an empty name", async () => {
    const result = await createCollection({ name: "  ", description: "Hooks" });

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Name is required",
      fieldErrors: { name: "Name is required" },
    });
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("returns a field error for a payload that isn't an object", async () => {
    const result = await createCollection("React Patterns");

    expect(result.success).toBe(false);
    expect(result.error).toEqual(expect.any(String));
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("puts a duplicate name under the name field", async () => {
    mocks.createCollection.mockRejectedValue(uniqueViolation());

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, data: null, error: DUPLICATE, fieldErrors: { name: DUPLICATE } });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("logs other database errors and answers with a generic message", async () => {
    mocks.createCollection.mockRejectedValue(new Error("connection lost"));

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Couldn't create the collection. Try again.",
      fieldErrors: null,
    });
    expect(console.error).toHaveBeenCalled();
  });
});

describe("updateCollection action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.updateCollection.mockResolvedValue({ id: COLLECTION_ID, name: "Hooks" });
  });

  it("updates the validated collection for the signed-in user", async () => {
    const result = await updateCollection(COLLECTION_ID, { name: " Hooks ", description: "" });

    expect(result).toEqual({
      success: true,
      data: { id: COLLECTION_ID, name: "Hooks" },
      error: null,
      fieldErrors: null,
      notFound: false,
    });
    expect(mocks.updateCollection).toHaveBeenCalledWith("user_1", COLLECTION_ID, { name: "Hooks", description: null });
  });

  it("refuses a signed-out request without touching the database", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await updateCollection(COLLECTION_ID, { name: "Hooks" });

    expect(result).toEqual({
      success: false,
      data: null,
      error: SIGNED_OUT_MESSAGE,
      fieldErrors: null,
      notFound: false,
    });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("answers not found for a malformed id", async () => {
    const result = await updateCollection("not a valid id!", { name: "Hooks" });

    expect(result).toMatchObject({ success: false, error: NOT_FOUND, notFound: true });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("returns a field error for an empty name", async () => {
    const result = await updateCollection(COLLECTION_ID, { name: "  " });

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Name is required",
      fieldErrors: { name: "Name is required" },
      notFound: false,
    });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("answers not found for a collection that is missing or another user's", async () => {
    mocks.updateCollection.mockResolvedValue(null);

    const result = await updateCollection(COLLECTION_ID, { name: "Hooks" });

    expect(result).toMatchObject({ success: false, error: NOT_FOUND, notFound: true });
  });

  it("puts a duplicate name under the name field", async () => {
    mocks.updateCollection.mockRejectedValue(uniqueViolation());

    const result = await updateCollection(COLLECTION_ID, { name: "React Patterns" });

    expect(result).toEqual({
      success: false,
      data: null,
      error: DUPLICATE,
      fieldErrors: { name: DUPLICATE },
      notFound: false,
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("logs other database errors and answers with a generic message", async () => {
    mocks.updateCollection.mockRejectedValue(new Error("connection lost"));

    const result = await updateCollection(COLLECTION_ID, { name: "Hooks" });

    expect(result).toMatchObject({ success: false, error: "Couldn't save the collection. Try again.", notFound: false });
    expect(console.error).toHaveBeenCalled();
  });
});

describe("deleteCollection action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
    mocks.deleteCollection.mockResolvedValue(true);
  });

  it("deletes the signed-in user's collection", async () => {
    const result = await deleteCollection(COLLECTION_ID);

    expect(result).toEqual({ success: true, data: { id: COLLECTION_ID }, error: null, notFound: false });
    expect(mocks.deleteCollection).toHaveBeenCalledWith("user_1", COLLECTION_ID);
  });

  it("refuses a signed-out request without touching the database", async () => {
    mocks.auth.mockResolvedValue(null);

    const result = await deleteCollection(COLLECTION_ID);

    expect(result).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE, notFound: false });
    expect(mocks.deleteCollection).not.toHaveBeenCalled();
  });

  it("answers not found for a malformed id", async () => {
    const result = await deleteCollection(42);

    expect(result).toEqual({ success: false, data: null, error: NOT_FOUND, notFound: true });
    expect(mocks.deleteCollection).not.toHaveBeenCalled();
  });

  it("answers not found for a collection that is missing or another user's", async () => {
    mocks.deleteCollection.mockResolvedValue(false);

    const result = await deleteCollection(COLLECTION_ID);

    expect(result).toEqual({ success: false, data: null, error: NOT_FOUND, notFound: true });
  });

  it("logs database errors and answers with a generic message", async () => {
    mocks.deleteCollection.mockRejectedValue(new Error("connection lost"));

    const result = await deleteCollection(COLLECTION_ID);

    expect(result).toEqual({
      success: false,
      data: null,
      error: "Couldn't delete the collection. Try again.",
      notFound: false,
    });
    expect(console.error).toHaveBeenCalled();
  });
});

describe("collection actions with the writes rate limit", () => {
  const REFUSED = { success: false, remaining: 0, reset: Date.now() + 10 * 60_000 };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.auth.mockResolvedValue(SESSION);
  });

  it("refuses a create without touching the database", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), fieldErrors: null });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.createCollection).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("refuses an edit without touching the database", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await updateCollection(COLLECTION_ID, { name: "React Patterns" });

    expect(result).toEqual({
      success: false,
      data: null,
      error: rateLimitMessage(REFUSED.reset),
      fieldErrors: null,
      notFound: false,
    });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("refuses a delete without touching the database", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce(REFUSED);

    const result = await deleteCollection(COLLECTION_ID);

    expect(result).toEqual({ success: false, data: null, error: rateLimitMessage(REFUSED.reset), notFound: false });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("writes", "user_1");
    expect(mocks.deleteCollection).not.toHaveBeenCalled();
  });

  it("checks the limit only after the input is valid", async () => {
    await createCollection({ name: "" });

    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });
});
