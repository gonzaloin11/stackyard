import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const mocks = vi.hoisted(() => ({
  subscriptionsList: vi.fn(),
  subscriptionsCancel: vi.fn(),
  customersCreate: vi.fn(),
  userUpdateMany: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    subscriptions: { list: mocks.subscriptionsList, cancel: mocks.subscriptionsCancel },
    customers: { create: mocks.customersCreate },
  }),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { user: { updateMany: mocks.userUpdateMany } } }));

import {
  billingStateFrom,
  cancelActiveSubscriptions,
  ensureStripeCustomer,
  isProStatus,
  pickCurrentSubscription,
  syncStripeCustomer,
} from "@/lib/billing";

// 2027-01-18T00:00:00Z and 2027-01-10T00:00:00Z
const PERIOD_END = 1_800_230_400;
const CANCEL_AT = 1_799_539_200;

interface SubscriptionInput {
  id?: string;
  status: Stripe.Subscription.Status;
  priceId?: string;
  periodEnd?: number;
  cancelAt?: number | null;
  noItems?: boolean;
}

function subscription({
  id = "sub_1",
  status,
  priceId = "price_monthly",
  periodEnd = PERIOD_END,
  cancelAt = null,
  noItems = false,
}: SubscriptionInput): Stripe.Subscription {
  return {
    id,
    status,
    cancel_at: cancelAt,
    items: { data: noItems ? [] : [{ price: { id: priceId }, current_period_end: periodEnd }] },
  } as unknown as Stripe.Subscription;
}

const NO_SUBSCRIPTION = {
  isPro: false,
  stripeSubscriptionId: null,
  stripeSubscriptionStatus: null,
  stripePriceId: null,
  stripeCurrentPeriodEnd: null,
  stripeCancelAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("isProStatus", () => {
  it.each(["active", "trialing"] as const)("grants Pro for %s", (status) => {
    expect(isProStatus(status)).toBe(true);
  });

  it.each(["past_due", "incomplete", "incomplete_expired", "unpaid", "canceled", "paused"] as const)(
    "doesn't grant Pro for %s",
    (status) => {
      expect(isProStatus(status)).toBe(false);
    },
  );
});

describe("pickCurrentSubscription", () => {
  it("prefers a subscription that grants Pro over a newer canceled one", () => {
    const paid = subscription({ id: "sub_paid", status: "active" });
    const canceled = subscription({ id: "sub_new", status: "canceled" });

    expect(pickCurrentSubscription([canceled, paid])).toBe(paid);
  });

  it("prefers a subscription that hasn't ended over a newer expired one", () => {
    const pastDue = subscription({ id: "sub_past_due", status: "past_due" });
    const expired = subscription({ id: "sub_abandoned", status: "incomplete_expired" });

    expect(pickCurrentSubscription([expired, pastDue])).toBe(pastDue);
  });

  it("falls back to the newest when every subscription has ended", () => {
    const newest = subscription({ id: "sub_newest", status: "canceled" });
    const older = subscription({ id: "sub_older", status: "incomplete_expired" });

    expect(pickCurrentSubscription([newest, older])).toBe(newest);
  });

  it("returns null for no subscriptions", () => {
    expect(pickCurrentSubscription([])).toBeNull();
  });
});

describe("billingStateFrom", () => {
  it("reads the price and period end from the subscription item", () => {
    expect(billingStateFrom(subscription({ id: "sub_1", status: "active", priceId: "price_yearly" }))).toEqual({
      isPro: true,
      stripeSubscriptionId: "sub_1",
      stripeSubscriptionStatus: "active",
      stripePriceId: "price_yearly",
      stripeCurrentPeriodEnd: new Date(PERIOD_END * 1000),
      stripeCancelAt: null,
    });
  });

  it("stores when a canceled subscription ends", () => {
    const state = billingStateFrom(subscription({ status: "active", cancelAt: CANCEL_AT }));

    expect(state.stripeCancelAt).toEqual(new Date(CANCEL_AT * 1000));
    expect(state.isPro).toBe(true);
  });

  it("keeps the status of a past_due subscription without granting Pro", () => {
    const state = billingStateFrom(subscription({ status: "past_due" }));

    expect(state.isPro).toBe(false);
    expect(state.stripeSubscriptionStatus).toBe("past_due");
  });

  it("has no price or period end for a subscription without items", () => {
    const state = billingStateFrom(subscription({ status: "active", noItems: true }));

    expect(state.stripePriceId).toBeNull();
    expect(state.stripeCurrentPeriodEnd).toBeNull();
  });

  it("clears every billing field without a subscription", () => {
    expect(billingStateFrom(null)).toEqual(NO_SUBSCRIPTION);
  });
});

describe("syncStripeCustomer", () => {
  it("writes the customer's current subscription to the user holding the customer id", async () => {
    mocks.subscriptionsList.mockResolvedValue({
      data: [subscription({ id: "sub_old", status: "canceled" }), subscription({ id: "sub_paid", status: "active" })],
    });
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });

    const result = await syncStripeCustomer("cus_1");

    expect(result).toBe("synced");
    expect(mocks.subscriptionsList).toHaveBeenCalledWith({ customer: "cus_1", status: "all", limit: 10 });
    expect(mocks.userUpdateMany).toHaveBeenCalledWith({
      where: { stripeCustomerId: "cus_1" },
      data: expect.objectContaining({ isPro: true, stripeSubscriptionId: "sub_paid" }),
    });
  });

  it("clears the billing fields when the customer has no subscriptions", async () => {
    mocks.subscriptionsList.mockResolvedValue({ data: [] });
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });

    await syncStripeCustomer("cus_1");

    expect(mocks.userUpdateMany).toHaveBeenCalledWith({ where: { stripeCustomerId: "cus_1" }, data: NO_SUBSCRIPTION });
  });

  it('answers "no-user" when no user holds the customer', async () => {
    mocks.subscriptionsList.mockResolvedValue({ data: [] });
    mocks.userUpdateMany.mockResolvedValue({ count: 0 });

    expect(await syncStripeCustomer("cus_unknown")).toBe("no-user");
  });
});

describe("ensureStripeCustomer", () => {
  it("returns the stored customer without calling Stripe", async () => {
    const customerId = await ensureStripeCustomer({ id: "user_1", email: "a@test.com", stripeCustomerId: "cus_1" });

    expect(customerId).toBe("cus_1");
    expect(mocks.customersCreate).not.toHaveBeenCalled();
    expect(mocks.userUpdateMany).not.toHaveBeenCalled();
  });

  it("creates the customer once with an idempotency key and fills only an empty column", async () => {
    mocks.customersCreate.mockResolvedValue({ id: "cus_new" });
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });

    const customerId = await ensureStripeCustomer({ id: "user_1", email: "a@test.com", stripeCustomerId: null });

    expect(customerId).toBe("cus_new");
    expect(mocks.customersCreate).toHaveBeenCalledWith(
      { email: "a@test.com", metadata: { userId: "user_1" } },
      { idempotencyKey: "devstash-customer-user_1" },
    );
    expect(mocks.userUpdateMany).toHaveBeenCalledWith({
      where: { id: "user_1", stripeCustomerId: null },
      data: { stripeCustomerId: "cus_new" },
    });
  });
});

describe("cancelActiveSubscriptions", () => {
  it("cancels every subscription that can still charge and skips ended ones", async () => {
    mocks.subscriptionsList.mockResolvedValue({
      data: [
        subscription({ id: "sub_active", status: "active" }),
        subscription({ id: "sub_trial", status: "trialing" }),
        subscription({ id: "sub_past_due", status: "past_due" }),
        subscription({ id: "sub_unpaid", status: "unpaid" }),
        subscription({ id: "sub_canceled", status: "canceled" }),
        subscription({ id: "sub_expired", status: "incomplete_expired" }),
      ],
    });
    mocks.subscriptionsCancel.mockResolvedValue({});

    await cancelActiveSubscriptions("cus_1");

    expect(mocks.subscriptionsList).toHaveBeenCalledWith({ customer: "cus_1", status: "all", limit: 10 });
    expect(mocks.subscriptionsCancel.mock.calls.map(([id]) => id)).toEqual([
      "sub_active",
      "sub_trial",
      "sub_past_due",
      "sub_unpaid",
    ]);
  });

  it("rethrows a Stripe error", async () => {
    const error = new Error("Stripe is down");
    mocks.subscriptionsList.mockResolvedValue({ data: [subscription({ id: "sub_active", status: "active" })] });
    mocks.subscriptionsCancel.mockRejectedValue(error);

    await expect(cancelActiveSubscriptions("cus_1")).rejects.toBe(error);
  });
});
