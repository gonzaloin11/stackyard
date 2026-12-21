import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SIGNED_OUT_MESSAGE } from "@/lib/auth-errors";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getBillingUser: vi.fn(),
  ensureStripeCustomer: vi.fn(),
  liveSubscriptionState: vi.fn(),
  checkRateLimit: vi.fn(),
  checkoutCreate: vi.fn(),
  portalCreate: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/users", () => ({ getBillingUser: mocks.getBillingUser }));
vi.mock("@/lib/billing", () => ({
  ensureStripeCustomer: mocks.ensureStripeCustomer,
  liveSubscriptionState: mocks.liveSubscriptionState,
}));
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    checkout: { sessions: { create: mocks.checkoutCreate } },
    billingPortal: { sessions: { create: mocks.portalCreate } },
  }),
}));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: mocks.checkRateLimit,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { openBillingPortal, startCheckout } from "@/actions/billing";

const SESSION = { user: { id: "user_1" } };
const FREE_USER = {
  id: "user_1",
  email: "ada@devstash.test",
  isPro: false,
  stripeCustomerId: null,
  stripePriceId: null,
  stripeSubscriptionStatus: null,
  stripeCurrentPeriodEnd: null,
  stripeCancelAt: null,
  isDemo: false,
};
const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_test_1";
const PORTAL_URL = "https://billing.stripe.com/p/session/test_1";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://devstash.test");
  vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_monthly");
  vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_yearly");
  mocks.auth.mockResolvedValue(SESSION);
  mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 9, reset: 0 });
  mocks.getBillingUser.mockResolvedValue(FREE_USER);
  mocks.ensureStripeCustomer.mockResolvedValue("cus_1");
  mocks.liveSubscriptionState.mockResolvedValue("none");
  mocks.checkoutCreate.mockResolvedValue({ id: "cs_test_1", url: CHECKOUT_URL });
  mocks.portalCreate.mockResolvedValue({ id: "bps_1", url: PORTAL_URL });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("startCheckout", () => {
  it("creates a subscription checkout for the chosen price and redirects to it", async () => {
    await startCheckout("yearly");

    expect(mocks.ensureStripeCustomer).toHaveBeenCalledWith(FREE_USER);
    expect(mocks.checkoutCreate).toHaveBeenCalledWith({
      mode: "subscription",
      customer: "cus_1",
      client_reference_id: "user_1",
      line_items: [{ price: "price_yearly", quantity: 1 }],
      subscription_data: { metadata: { userId: "user_1" } },
      success_url: "https://devstash.test/settings?checkout=success#billing",
      cancel_url: "https://devstash.test/settings?checkout=canceled#billing",
    });
    expect(mocks.redirect).toHaveBeenCalledWith(CHECKOUT_URL);
  });

  it("uses the monthly price for a monthly checkout", async () => {
    await startCheckout("monthly");

    expect(mocks.checkoutCreate.mock.calls[0]?.[0]?.line_items).toEqual([{ price: "price_monthly", quantity: 1 }]);
  });

  it("returns a checkout started on /upgrade there when it is canceled", async () => {
    await startCheckout("monthly", "upgrade");

    const params = mocks.checkoutCreate.mock.calls[0]?.[0];
    expect(params?.success_url).toBe("https://devstash.test/settings?checkout=success#billing");
    expect(params?.cancel_url).toBe("https://devstash.test/upgrade?checkout=canceled");
  });

  it("returns a checkout started on Settings there when it is canceled", async () => {
    await startCheckout("monthly", "settings");

    expect(mocks.checkoutCreate.mock.calls[0]?.[0]?.cancel_url).toBe(
      "https://devstash.test/settings?checkout=canceled#billing",
    );
  });

  it("refuses a checkout source that isn't one of the app's pages", async () => {
    const result = await startCheckout("monthly", "https://evil.test");

    expect(result).toEqual({ success: false, data: null, error: "Couldn't start checkout. Try again." });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("refuses a signed-out request", async () => {
    mocks.auth.mockResolvedValue(null);

    expect(await startCheckout("monthly")).toEqual({ success: false, data: null, error: SIGNED_OUT_MESSAGE });
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("refuses a period that isn't monthly or yearly", async () => {
    expect(await startCheckout("weekly")).toEqual({ success: false, data: null, error: "Choose monthly or yearly" });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("refuses when rate limited, before reading the user", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 60_000 });

    const result = await startCheckout("monthly");

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/^Too many attempts/);
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("billing", "user_1");
    expect(mocks.getBillingUser).not.toHaveBeenCalled();
  });

  it("answers signed out when the session outlived the account", async () => {
    mocks.getBillingUser.mockResolvedValue(null);

    expect((await startCheckout("monthly")).error).toBe(SIGNED_OUT_MESSAGE);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("refuses the shared demo account", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, isDemo: true });

    expect((await startCheckout("monthly")).error).toBe("The shared demo account can't subscribe.");
    expect(mocks.ensureStripeCustomer).not.toHaveBeenCalled();
  });

  it("refuses a user who already has Pro", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, isPro: true, stripeCustomerId: "cus_1" });

    expect((await startCheckout("yearly")).error).toBe("You already have Pro. Use Manage billing to change your plan.");
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("skips the subscription check for a user without a customer", async () => {
    await startCheckout("monthly");

    expect(mocks.liveSubscriptionState).not.toHaveBeenCalled();
  });

  it("refuses a customer whose subscription the webhook hasn't reported yet", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" });
    mocks.liveSubscriptionState.mockResolvedValue("live");

    expect((await startCheckout("monthly")).error).toBe("You already have Pro. Use Manage billing to change your plan.");
    expect(mocks.liveSubscriptionState).toHaveBeenCalledWith("cus_1");
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("refuses with a pending-payment message while a first payment can still complete", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" });
    mocks.liveSubscriptionState.mockResolvedValue("incomplete");

    expect((await startCheckout("monthly")).error).toBe(
      "Your last Pro payment is still pending. Finish it, or try again once it expires (within a day).",
    );
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("starts checkout for a returning customer whose subscriptions have all ended", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" });

    await startCheckout("monthly");

    expect(mocks.checkoutCreate).toHaveBeenCalled();
  });

  it("answers the generic error when the subscription check fails", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" });
    mocks.liveSubscriptionState.mockRejectedValue(new Error("Stripe is down"));

    expect((await startCheckout("monthly")).error).toBe("Couldn't start checkout. Try again.");
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("logs a Stripe error and answers without redirecting", async () => {
    mocks.checkoutCreate.mockRejectedValue(new Error("Stripe is down"));

    expect(await startCheckout("monthly")).toEqual({
      success: false,
      data: null,
      error: "Couldn't start checkout. Try again.",
    });
    expect(console.error).toHaveBeenCalledWith("Starting checkout failed", expect.any(Error));
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("treats a session without a URL as a failure", async () => {
    mocks.checkoutCreate.mockResolvedValue({ id: "cs_test_1", url: null });

    expect((await startCheckout("monthly")).error).toBe("Couldn't start checkout. Try again.");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("openBillingPortal", () => {
  const CUSTOMER = { ...FREE_USER, isPro: true, stripeCustomerId: "cus_1" };

  beforeEach(() => {
    mocks.getBillingUser.mockResolvedValue(CUSTOMER);
  });

  it("opens the customer's portal returning to the Billing card", async () => {
    await openBillingPortal();

    expect(mocks.portalCreate).toHaveBeenCalledWith({
      customer: "cus_1",
      return_url: "https://devstash.test/settings#billing",
    });
    expect(mocks.redirect).toHaveBeenCalledWith(PORTAL_URL);
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("billing", "user_1");
  });

  it("answers that there's nothing to manage for a user without a customer", async () => {
    mocks.getBillingUser.mockResolvedValue(FREE_USER);

    expect((await openBillingPortal()).error).toBe("There's no billing account to manage yet.");
    expect(mocks.portalCreate).not.toHaveBeenCalled();
  });

  it("refuses a signed-out request", async () => {
    mocks.auth.mockResolvedValue(null);

    expect((await openBillingPortal()).error).toBe(SIGNED_OUT_MESSAGE);
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("refuses when rate limited", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 60_000 });

    expect((await openBillingPortal()).error).toMatch(/^Too many attempts/);
    expect(mocks.portalCreate).not.toHaveBeenCalled();
  });

  it("answers signed out when the session outlived the account", async () => {
    mocks.getBillingUser.mockResolvedValue(null);

    expect((await openBillingPortal()).error).toBe(SIGNED_OUT_MESSAGE);
  });

  it("logs a Stripe error and answers without redirecting", async () => {
    mocks.portalCreate.mockRejectedValue(new Error("Stripe is down"));

    expect(await openBillingPortal()).toEqual({ success: false, data: null, error: "Couldn't open billing. Try again." });
    expect(console.error).toHaveBeenCalledWith("Opening the billing portal failed", expect.any(Error));
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
