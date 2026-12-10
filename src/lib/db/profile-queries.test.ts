import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  itemGroupBy: vi.fn(),
  itemTypeFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    item: { groupBy: mocks.itemGroupBy },
    itemType: { findMany: mocks.itemTypeFindMany },
  },
}));

import { getItemCountsByType } from "@/lib/db/items";
import { getProfileUser } from "@/lib/db/users";

const CREATED_AT = new Date("2026-12-01T10:00:00Z");

describe("getProfileUser", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reports whether a password exists without returning the hash", async () => {
    mocks.userFindUnique.mockResolvedValue({
      email: "test@test.com",
      name: "Test",
      image: null,
      createdAt: CREATED_AT,
      password: "$2b$12$hash",
    });

    const user = await getProfileUser("user_1");

    expect(user).toEqual({
      email: "test@test.com",
      name: "Test",
      image: null,
      createdAt: CREATED_AT,
      hasPassword: true,
      isDemo: false,
    });
    expect(mocks.userFindUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "user_1" } }));
  });

  it("flags GitHub-only users and the demo user", async () => {
    mocks.userFindUnique.mockResolvedValue({
      email: "demo@devstash.io",
      name: null,
      image: "https://avatars.example/1",
      createdAt: CREATED_AT,
      password: null,
    });

    const user = await getProfileUser("user_1");

    expect(user).toMatchObject({ hasPassword: false, isDemo: true });
  });

  it("returns null for a missing user", async () => {
    mocks.userFindUnique.mockResolvedValue(null);

    expect(await getProfileUser("user_1")).toBeNull();
  });
});

describe("getItemCountsByType", () => {
  beforeEach(() => vi.clearAllMocks());

  it("counts the user's items per system type, with 0 for unused types", async () => {
    mocks.itemGroupBy.mockResolvedValue([
      { itemTypeId: "sys_snippet", _count: { _all: 4 } },
      { itemTypeId: "sys_link", _count: { _all: 2 } },
    ]);
    mocks.itemTypeFindMany.mockResolvedValue([
      { id: "sys_snippet", name: "snippet" },
      { id: "sys_link", name: "link" },
    ]);

    const counts = await getItemCountsByType("user_1");

    expect(counts).toEqual({ snippet: 4, prompt: 0, command: 0, note: 0, link: 2, file: 0, image: 0 });
    expect(mocks.itemGroupBy).toHaveBeenCalledWith({
      by: ["itemTypeId"],
      where: { userId: "user_1", itemType: { isSystem: true } },
      _count: { _all: true },
    });
  });

  it("ignores type names that aren't system slugs", async () => {
    mocks.itemGroupBy.mockResolvedValue([{ itemTypeId: "weird", _count: { _all: 1 } }]);
    mocks.itemTypeFindMany.mockResolvedValue([{ id: "weird", name: "custom" }]);

    const counts = await getItemCountsByType("user_1");

    expect(Object.values(counts).every((count) => count === 0)).toBe(true);
  });
});
