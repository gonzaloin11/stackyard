import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCollection: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/collections", () => ({ createCollection: mocks.createCollection }));

import { createCollection } from "@/actions/collections";

const SESSION = { user: { id: "user_1" } };
const CREATED = { id: "col_new", name: "React Patterns" };
const DUPLICATE = "You already have a collection with this name.";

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
