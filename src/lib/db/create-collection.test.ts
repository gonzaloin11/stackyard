import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collectionCreate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: { create: mocks.collectionCreate },
  },
}));

import { createCollection } from "@/lib/db/collections";

describe("createCollection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collectionCreate.mockResolvedValue({ id: "col_new", name: "React Patterns" });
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

  it("lets the database error through", async () => {
    const error = new Error("Unique constraint failed");
    mocks.collectionCreate.mockRejectedValue(error);

    await expect(createCollection("user_1", { name: "React Patterns", description: null })).rejects.toBe(error);
  });
});
