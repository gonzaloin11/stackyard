import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { periodForPrice, priceIdFor } from "@/lib/billing-prices";

describe("billing prices", () => {
  beforeEach(() => {
    vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_monthly");
    vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_yearly");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("priceIdFor", () => {
    it("reads the price for each period", () => {
      expect(priceIdFor("monthly")).toBe("price_monthly");
      expect(priceIdFor("yearly")).toBe("price_yearly");
    });

    it("names the missing variable", () => {
      vi.stubEnv("STRIPE_PRICE_ID_YEARLY", undefined);

      expect(() => priceIdFor("yearly")).toThrow("STRIPE_PRICE_ID_YEARLY is not set");
    });

    it("treats an empty value as missing", () => {
      vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "");

      expect(() => priceIdFor("monthly")).toThrow("STRIPE_PRICE_ID_MONTHLY is not set");
    });
  });

  describe("periodForPrice", () => {
    it("maps each configured price to its period", () => {
      expect(periodForPrice("price_monthly")).toBe("monthly");
      expect(periodForPrice("price_yearly")).toBe("yearly");
    });

    it("returns null for a price this app doesn't sell", () => {
      expect(periodForPrice("price_other")).toBeNull();
    });

    it("returns null without a price", () => {
      expect(periodForPrice(null)).toBeNull();
    });
  });
});
