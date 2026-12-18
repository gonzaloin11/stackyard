import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ userFindUnique: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: mocks.userFindUnique } } }));

import { DEMO_USER_EMAIL, getBillingUser } from "@/lib/db/users";

const PERIOD_END = new Date("2027-01-18T00:00:00Z");

const BILLING_ROW = {
  id: "user_1",
  email: "a@test.com",
  isPro: true,
  stripeCustomerId: "cus_1",
  stripePriceId: "price_monthly",
  stripeSubscriptionStatus: "active",
  stripeCurrentPeriodEnd: PERIOD_END,
  stripeCancelAt: null,
};

describe("getBillingUser", () => {
  beforeEach(() => vi.clearAllMocks());

  it("selects only the billing fields of the user's own row", async () => {
    mocks.userFindUnique.mockResolvedValue(BILLING_ROW);

    const user = await getBillingUser("user_1");

    expect(user).toEqual({ ...BILLING_ROW, isDemo: false });
    expect(mocks.userFindUnique).toHaveBeenCalledWith({
      where: { id: "user_1" },
      select: {
        id: true,
        email: true,
        isPro: true,
        stripeCustomerId: true,
        stripePriceId: true,
        stripeSubscriptionStatus: true,
        stripeCurrentPeriodEnd: true,
        stripeCancelAt: true,
      },
    });
  });

  it("marks the shared demo account", async () => {
    mocks.userFindUnique.mockResolvedValue({ ...BILLING_ROW, email: DEMO_USER_EMAIL });

    const user = await getBillingUser("user_demo");

    expect(user?.isDemo).toBe(true);
  });

  it("returns null when the user is gone", async () => {
    mocks.userFindUnique.mockResolvedValue(null);

    expect(await getBillingUser("user_deleted")).toBeNull();
  });
});
