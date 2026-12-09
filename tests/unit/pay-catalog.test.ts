import { describe, expect, it } from "vitest";
import {
  FX,
  PRODUCTS,
  PRODUCT_IDS,
  isProductId,
  priceText,
  quote,
  regionOf,
  reversal,
} from "@/lib/pay/catalog";

describe("regions", () => {
  it("puts Kenya and the rest of Africa in africa", () => {
    expect(regionOf("KE")).toBe("africa");
    expect(regionOf("ng")).toBe("africa");
  });

  it("charges the highest price when the country is unknown", () => {
    expect(regionOf("US")).toBe("americas");
    expect(regionOf("CA")).toBe("americas");
    expect(regionOf(null)).toBe("americas");
    expect(regionOf("")).toBe("americas");
  });

  it("uses world prices for everywhere else", () => {
    expect(regionOf("DE")).toBe("world");
    expect(regionOf("jp")).toBe("world");
  });
});

describe("quote", () => {
  it("charges Kenya in whole shillings", () => {
    const price = quote("glaze-4000", "KE");
    expect(price).toMatchObject({ currency: "KES", region: "africa" });
    expect(price.amount).toBe(Math.round((50 * FX.KES) / 100) * 100);
    expect(price.amount % 100).toBe(0);
  });

  it("charges everyone else in dollars from the table", () => {
    expect(quote("plus-60", "US")).toMatchObject({ currency: "USD", amount: 300 });
    expect(quote("plus-60", "DE").amount).toBe(150);
    expect(quote("plus-60", null).amount).toBe(300);
  });

  it("never sells below 50 cents and never prices a bigger pack lower per Glaze", () => {
    for (const id of PRODUCT_IDS) {
      for (const cents of Object.values(PRODUCTS[id].usd)) expect(cents).toBeGreaterThanOrEqual(50);
    }
    for (const region of ["africa", "americas", "world"] as const) {
      const rates = (["glaze-4000", "glaze-10000", "glaze-20000"] as const).map(
        (id) => PRODUCTS[id].usd[region] / PRODUCTS[id].glaze,
      );
      expect(rates[0]!).toBeGreaterThanOrEqual(rates[1]!);
      expect(rates[1]!).toBeGreaterThanOrEqual(rates[2]!);
    }
  });

  it("writes prices for people", () => {
    expect(priceText({ currency: "USD", amount: 250 })).toBe("$2.50");
    expect(priceText({ currency: "KES", amount: 6500 })).toBe("KES 65");
  });

  it("knows only its own product ids", () => {
    expect(isProductId("plus-60")).toBe(true);
    expect(isProductId("toString")).toBe(false);
    expect(isProductId(5)).toBe(false);
  });
});

describe("reversal", () => {
  it("takes back only the unspent bought Glaze", () => {
    expect(reversal("glaze-4000", { bought: 5000, plusUntil: 0 })).toEqual({
      bought: 1000,
      plusUntil: 0,
      took: 4000,
    });
    expect(reversal("glaze-4000", { bought: 500, plusUntil: 0 }).took).toBe(500);
  });

  it("takes 60 days off Plus and never goes below zero", () => {
    const day = 24 * 60 * 60 * 1000;
    expect(reversal("plus-60", { bought: 10, plusUntil: 100 * day }).plusUntil).toBe(40 * day);
    expect(reversal("plus-60", { bought: 10, plusUntil: 5 * day }).plusUntil).toBe(0);
  });
});
