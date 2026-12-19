import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collectionCreate: vi.fn(),
  transaction: vi.fn(),
  assertCanCreateCollection: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { $transaction: mocks.transaction },
}));
vi.mock("@/lib/db/usage-limits", () => ({ assertCanCreateCollection: mocks.assertCanCreateCollection }));

import { createCollection } from "@/lib/db/collections";
import { PlanLimitError } from "@/lib/usage-limits";

// The transaction client the create runs on
const TX = { collection: { create: mocks.collectionCreate } };

describe("createCollection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collectionCreate.mockResolvedValue({ id: "col_new", name: "React Patterns" });
    mocks.assertCanCreateCollection.mockResolvedValue(undefined);
    mocks.transaction.mockImplementation((run: (tx: unknown) => unknown) => run(TX));
  });

  it("creates the collection for the user and returns its id and name", async () => {
    const collection = await createCollection("user_1", { name: "React Patterns", description: "Hooks" });

    expect(mocks.collectionCreate).toHaveBeenCalledWith({
      data: { userId: "user_1", name: "React Patterns", description: "Hooks" },
      select: { id: true, name: true },
    });
    expect(collection).toEqual({ id: "col_new", name: "React Patterns" });
  });

  it("stores a null description", async () => {
    await createCollection("user_1", { name: "React Patterns", description: null });

    expect(mocks.collectionCreate.mock.calls[0]?.[0]?.data.description).toBeNull();
  });

  it("checks the collection limit first, inside a Serializable transaction", async () => {
    await createCollection("user_1", { name: "React Patterns", description: null });

    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
    expect(mocks.assertCanCreateCollection).toHaveBeenCalledWith(TX, "user_1");
    expect(mocks.assertCanCreateCollection.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.collectionCreate.mock.invocationCallOrder[0] ?? -1,
    );
  });

  it("rolls back with nothing created when the user is at the limit", async () => {
    const limit = new PlanLimitError("collections");
    mocks.assertCanCreateCollection.mockRejectedValue(limit);

    await expect(createCollection("user_1", { name: "React Patterns", description: null })).rejects.toBe(limit);
    expect(mocks.collectionCreate).not.toHaveBeenCalled();
  });

  it("lets the database error through", async () => {
    const error = new Error("Unique constraint failed");
    mocks.collectionCreate.mockRejectedValue(error);

    await expect(createCollection("user_1", { name: "React Patterns", description: null })).rejects.toBe(error);
  });
});
