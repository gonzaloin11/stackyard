import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";

const mocks = vi.hoisted(() => ({
  txUserFindUnique: vi.fn(),
  txItemCount: vi.fn(),
  txCollectionCount: vi.fn(),
  userFindUnique: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.userFindUnique } } }));

import { FREE_LIMITS } from "@/lib/constants/limits";
import {
  assertCanCreateCollection,
  assertCanCreateItem,
  assertProAccess,
  hasUserProAccess,
} from "@/lib/db/usage-limits";
import { PlanLimitError } from "@/lib/usage-limits";

const tx = {
  user: { findUnique: mocks.txUserFindUnique },
  item: { count: mocks.txItemCount },
  collection: { count: mocks.txCollectionCount },
} as unknown as Prisma.TransactionClient;

const USER_ID = "user_1";

function asUser(isPro: boolean | null) {
  mocks.txUserFindUnique.mockResolvedValue(isPro === null ? null : { isPro });
  mocks.userFindUnique.mockResolvedValue(isPro === null ? null : { isPro });
}

async function limitOf(promise: Promise<void>): Promise<string | null> {
  try {
    await promise;
    return null;
  } catch (error) {
    if (error instanceof PlanLimitError) return error.limit;
    throw error;
  }
}

describe("usage-limits checks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("FEATURE_GATING_ENABLED", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("assertCanCreateItem", () => {
    it.each(["snippet", "file", "image"])("lets a Pro user create a %s without counting", async (type) => {
      asUser(true);

      await expect(assertCanCreateItem(tx, USER_ID, type)).resolves.toBeUndefined();
      expect(mocks.txItemCount).not.toHaveBeenCalled();
      expect(mocks.txUserFindUnique).toHaveBeenCalledWith({ where: { id: USER_ID }, select: { isPro: true } });
    });

    it("lets a Free user at the limit create anything while gating is off, without counting", async () => {
      vi.stubEnv("FEATURE_GATING_ENABLED", "false");
      asUser(false);
      mocks.txItemCount.mockResolvedValue(FREE_LIMITS.items);

      await expect(assertCanCreateItem(tx, USER_ID, "snippet")).resolves.toBeUndefined();
      await expect(assertCanCreateItem(tx, USER_ID, "image")).resolves.toBeUndefined();
      expect(mocks.txItemCount).not.toHaveBeenCalled();
    });

    it("lets a Free user below the limit create an item", async () => {
      asUser(false);
      mocks.txItemCount.mockResolvedValue(FREE_LIMITS.items - 1);

      await expect(assertCanCreateItem(tx, USER_ID, "snippet")).resolves.toBeUndefined();
    });

    it("refuses a Free user at the limit", async () => {
      asUser(false);
      mocks.txItemCount.mockResolvedValue(FREE_LIMITS.items);

      expect(await limitOf(assertCanCreateItem(tx, USER_ID, "snippet"))).toBe("items");
    });

    it("counts only the user's own items", async () => {
      asUser(false);
      mocks.txItemCount.mockResolvedValue(0);

      await assertCanCreateItem(tx, USER_ID, "note");

      expect(mocks.txItemCount).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    });

    it.each(["file", "image"])("refuses a %s item for a Free user with no items", async (type) => {
      asUser(false);
      mocks.txItemCount.mockResolvedValue(0);

      expect(await limitOf(assertCanCreateItem(tx, USER_ID, type))).toBe("files");
    });

    it.each(["snippet", "note", "link"])("lets a Free user create a %s", async (type) => {
      asUser(false);
      mocks.txItemCount.mockResolvedValue(0);

      expect(await limitOf(assertCanCreateItem(tx, USER_ID, type))).toBeNull();
    });

    it("treats a missing user row as Free", async () => {
      asUser(null);
      mocks.txItemCount.mockResolvedValue(FREE_LIMITS.items);

      expect(await limitOf(assertCanCreateItem(tx, USER_ID, "snippet"))).toBe("items");
    });
  });

  describe("assertCanCreateCollection", () => {
    it("lets a Pro user create a collection without counting", async () => {
      asUser(true);

      await expect(assertCanCreateCollection(tx, USER_ID)).resolves.toBeUndefined();
      expect(mocks.txCollectionCount).not.toHaveBeenCalled();
    });

    it("lets a Free user at the limit create one while gating is off, without counting", async () => {
      vi.stubEnv("FEATURE_GATING_ENABLED", "false");
      asUser(false);
      mocks.txCollectionCount.mockResolvedValue(FREE_LIMITS.collections);

      await expect(assertCanCreateCollection(tx, USER_ID)).resolves.toBeUndefined();
      expect(mocks.txCollectionCount).not.toHaveBeenCalled();
    });

    it("lets a Free user below the limit create a collection", async () => {
      asUser(false);
      mocks.txCollectionCount.mockResolvedValue(FREE_LIMITS.collections - 1);

      await expect(assertCanCreateCollection(tx, USER_ID)).resolves.toBeUndefined();
    });

    it("refuses a Free user at the limit", async () => {
      asUser(false);
      mocks.txCollectionCount.mockResolvedValue(FREE_LIMITS.collections);

      expect(await limitOf(assertCanCreateCollection(tx, USER_ID))).toBe("collections");
    });

    it("counts only the user's own collections", async () => {
      asUser(false);
      mocks.txCollectionCount.mockResolvedValue(0);

      await assertCanCreateCollection(tx, USER_ID);

      expect(mocks.txCollectionCount).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    });

    it("treats a missing user row as Free", async () => {
      asUser(null);
      mocks.txCollectionCount.mockResolvedValue(FREE_LIMITS.collections);

      expect(await limitOf(assertCanCreateCollection(tx, USER_ID))).toBe("collections");
    });
  });

  describe("assertProAccess", () => {
    it("passes a Pro user", async () => {
      asUser(true);

      await expect(assertProAccess(USER_ID)).resolves.toBeUndefined();
      expect(mocks.userFindUnique).toHaveBeenCalledWith({ where: { id: USER_ID }, select: { isPro: true } });
    });

    it("refuses a Free user with the files limit", async () => {
      asUser(false);

      expect(await limitOf(assertProAccess(USER_ID))).toBe("files");
    });

    it("passes a Free user while gating is off", async () => {
      vi.stubEnv("FEATURE_GATING_ENABLED", "false");
      asUser(false);

      await expect(assertProAccess(USER_ID)).resolves.toBeUndefined();
    });

    it("treats a missing user row as Free", async () => {
      asUser(null);

      expect(await limitOf(assertProAccess(USER_ID))).toBe("files");
    });

    it("refuses a Free user with the limit the caller names", async () => {
      asUser(false);

      expect(await limitOf(assertProAccess(USER_ID, "ai"))).toBe("ai");
    });

    it("passes a Pro user for any limit", async () => {
      asUser(true);

      await expect(assertProAccess(USER_ID, "ai")).resolves.toBeUndefined();
    });
  });

  describe("hasUserProAccess", () => {
    it("is true for a Pro user", async () => {
      asUser(true);

      expect(await hasUserProAccess(USER_ID)).toBe(true);
      expect(mocks.userFindUnique).toHaveBeenCalledWith({ where: { id: USER_ID }, select: { isPro: true } });
    });

    it("is false for a Free user", async () => {
      asUser(false);

      expect(await hasUserProAccess(USER_ID)).toBe(false);
    });

    it("is true for a Free user while gating is off", async () => {
      vi.stubEnv("FEATURE_GATING_ENABLED", "false");
      asUser(false);

      expect(await hasUserProAccess(USER_ID)).toBe(true);
    });

    it("is false for a missing user row", async () => {
      asUser(null);

      expect(await hasUserProAccess(USER_ID)).toBe(false);
    });
  });
});
