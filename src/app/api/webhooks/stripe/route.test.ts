import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  syncStripeCustomer: vi.fn(),
  cancelActiveSubscriptions: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({ getStripe: () => ({ webhooks: { constructEvent: mocks.constructEvent } }) }));
vi.mock("@/lib/billing", () => ({
  syncStripeCustomer: mocks.syncStripeCustomer,
  cancelActiveSubscriptions: mocks.cancelActiveSubscriptions,
}));

import { POST } from "@/app/api/webhooks/stripe/route";

const SECRET = "whsec_test";
const BODY = '{"id":"evt_1","type":"customer.subscription.updated"}';

function post({ signature = "t=1,v1=abc", body = BODY }: { signature?: string | null; body?: string } = {}) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (signature) headers.set("stripe-signature", signature);
  return POST(new Request("http://localhost/api/webhooks/stripe", { method: "POST", headers, body }));
}

function event(type: string, customer: unknown = "cus_1") {
  return { id: "evt_1", type, data: { object: { id: "obj_1", customer } } };
}

describe("POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_1");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mocks.constructEvent.mockReturnValue(event("customer.subscription.updated"));
    mocks.syncStripeCustomer.mockResolvedValue("synced");
    mocks.cancelActiveSubscriptions.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("answers 500 without a webhook secret, before verifying anything", async () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "");

    const response = await post();

    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("Webhook not configured");
    expect(mocks.constructEvent).not.toHaveBeenCalled();
  });

  it("answers 500 without a Stripe secret key, before verifying anything", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");

    const response = await post();

    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("Webhook not configured");
    expect(mocks.constructEvent).not.toHaveBeenCalled();
  });

  it("answers 400 without a signature", async () => {
    const response = await post({ signature: null });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Missing signature");
    expect(mocks.constructEvent).not.toHaveBeenCalled();
  });

  it("answers 400 when the signature doesn't verify, and syncs nothing", async () => {
    mocks.constructEvent.mockImplementation(() => {
      throw new Error("No signatures found matching the expected signature for payload");
    });

    const response = await post({ signature: "t=1,v1=bad" });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Invalid signature");
    expect(mocks.syncStripeCustomer).not.toHaveBeenCalled();
  });

  it("verifies the raw body text with the signature and the secret", async () => {
    await post();

    expect(mocks.constructEvent).toHaveBeenCalledWith(BODY, "t=1,v1=abc", SECRET);
  });

  it.each([
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "customer.subscription.paused",
    "customer.subscription.resumed",
  ])("syncs the customer for %s", async (type) => {
    mocks.constructEvent.mockReturnValue(event(type));

    const response = await post();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expect(mocks.syncStripeCustomer).toHaveBeenCalledWith("cus_1");
  });

  it("answers 200 without syncing for an event it doesn't handle", async () => {
    mocks.constructEvent.mockReturnValue(event("invoice.paid"));

    const response = await post();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ received: true });
    expect(mocks.syncStripeCustomer).not.toHaveBeenCalled();
  });

  it("answers 200 without syncing for an event without a customer", async () => {
    mocks.constructEvent.mockReturnValue(event("checkout.session.completed", null));

    const response = await post();

    expect(response.status).toBe(200);
    expect(mocks.syncStripeCustomer).not.toHaveBeenCalled();
  });

  it("takes the id of an expanded customer object", async () => {
    mocks.constructEvent.mockReturnValue(event("customer.subscription.updated", { id: "cus_expanded", object: "customer" }));

    await post();

    expect(mocks.syncStripeCustomer).toHaveBeenCalledWith("cus_expanded");
  });

  it("answers 200, warns and cancels what can still charge when no user holds the customer", async () => {
    mocks.syncStripeCustomer.mockResolvedValue("no-user");

    const response = await post();

    expect(response.status).toBe(200);
    expect(mocks.cancelActiveSubscriptions).toHaveBeenCalledWith("cus_1");
    expect(console.warn).toHaveBeenCalledWith(
      "Stripe webhook: no user holds this customer",
      expect.objectContaining({ type: "customer.subscription.updated", id: "evt_1" }),
    );
  });

  it("answers 500 when canceling a deleted account's subscription fails, so Stripe retries", async () => {
    mocks.syncStripeCustomer.mockResolvedValue("no-user");
    mocks.cancelActiveSubscriptions.mockRejectedValue(new Error("Stripe is down"));

    const response = await post();

    expect(response.status).toBe(500);
  });

  it("doesn't cancel anything for a synced customer", async () => {
    await post();

    expect(mocks.cancelActiveSubscriptions).not.toHaveBeenCalled();
  });

  it("answers 500 when the sync fails, so Stripe retries", async () => {
    mocks.syncStripeCustomer.mockRejectedValue(new Error("Stripe is down"));

    const response = await post();

    expect(response.status).toBe(500);
    expect(console.error).toHaveBeenCalledWith("Stripe webhook sync failed", expect.any(Error));
  });
});
