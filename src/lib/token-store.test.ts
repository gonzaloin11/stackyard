import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  tokenDeleteMany: vi.fn(),
  tokenCreate: vi.fn(),
  tokenFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
    verificationToken: {
      deleteMany: mocks.tokenDeleteMany,
      create: mocks.tokenCreate,
      findFirst: mocks.tokenFindFirst,
    },
  },
}));

import { issueTokenWithCooldown } from "@/lib/token-store";

const NOW = new Date("2026-12-15T12:00:00Z");
const IDENTIFIER = "test-kind:test@test.com";
const TTL_MS = 60 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;
const OPTIONS = { ttlMs: TTL_MS, cooldownMs: COOLDOWN_MS };

// The newest stored row for a token created `ageMs` ago
function rowCreatedAgo(ageMs: number) {
  return { expires: new Date(NOW.getTime() - ageMs + TTL_MS) };
}

describe("issueTokenWithCooldown", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    // An interactive transaction gets the same mocked client
    mocks.transaction.mockImplementation((callback: (tx: unknown) => unknown) =>
      callback({
        verificationToken: {
          findFirst: mocks.tokenFindFirst,
          deleteMany: mocks.tokenDeleteMany,
          create: mocks.tokenCreate,
        },
      }),
    );
    mocks.tokenFindFirst.mockResolvedValue(null);
    mocks.tokenDeleteMany.mockResolvedValue({ count: 0 });
    mocks.tokenCreate.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs one Serializable transaction", async () => {
    await issueTokenWithCooldown(IDENTIFIER, OPTIONS);

    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
  });

  it("reads the newest row for the identifier", async () => {
    await issueTokenWithCooldown(IDENTIFIER, OPTIONS);

    expect(mocks.tokenFindFirst).toHaveBeenCalledWith({
      where: { identifier: IDENTIFIER },
      select: { expires: true },
      orderBy: { expires: "desc" },
    });
  });

  it("with no earlier row, deletes by identifier, then stores only the hash, expiring after the TTL", async () => {
    const token = await issueTokenWithCooldown(IDENTIFIER, OPTIONS);

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(mocks.tokenDeleteMany).toHaveBeenCalledWith({ where: { identifier: IDENTIFIER } });
    expect(mocks.tokenCreate).toHaveBeenCalledOnce();
    expect(mocks.tokenCreate).toHaveBeenCalledWith({
      data: {
        identifier: IDENTIFIER,
        token: createHash("sha256").update(token!).digest("hex"),
        expires: new Date(NOW.getTime() + TTL_MS),
      },
    });
    expect(mocks.tokenDeleteMany.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.tokenCreate.mock.invocationCallOrder[0],
    );
  });

  it("returns null and writes nothing while the newest row is younger than the cooldown", async () => {
    mocks.tokenFindFirst.mockResolvedValue(rowCreatedAgo(COOLDOWN_MS - 1));

    expect(await issueTokenWithCooldown(IDENTIFIER, OPTIONS)).toBeNull();
    expect(mocks.tokenDeleteMany).not.toHaveBeenCalled();
    expect(mocks.tokenCreate).not.toHaveBeenCalled();
  });

  it("issues a new token once the cooldown has passed", async () => {
    mocks.tokenFindFirst.mockResolvedValue(rowCreatedAgo(COOLDOWN_MS));

    expect(await issueTokenWithCooldown(IDENTIFIER, OPTIONS)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(mocks.tokenDeleteMany).toHaveBeenCalledOnce();
    expect(mocks.tokenCreate).toHaveBeenCalledOnce();
  });

  it("rejects with the same error when Postgres aborts the transaction", async () => {
    const error = new Error("Transaction failed due to a write conflict or a deadlock");
    mocks.transaction.mockRejectedValue(error);

    await expect(issueTokenWithCooldown(IDENTIFIER, OPTIONS)).rejects.toBe(error);
  });
});
