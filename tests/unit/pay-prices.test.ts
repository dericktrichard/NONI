import { describe, expect, it } from "vitest";
import { PRODUCT_IDS, PRODUCTS, priceText, quote } from "@/lib/pay/catalog";
import { priceList } from "@/lib/pay/prices";

describe("priceList", () => {
  it("lists every product once, in catalog order", () => {
    expect(priceList("US").map((item) => item.id)).toEqual(PRODUCT_IDS);
  });

  it("shows shillings in Kenya and dollars elsewhere", () => {
    expect(priceList("KE").every((item) => item.price.startsWith("KES "))).toBe(true);
    expect(priceList("DE").every((item) => item.price.startsWith("$"))).toBe(true);
  });

  it("prices an unknown country at the highest rate", () => {
    expect(priceList(null)).toEqual(priceList("US"));
  });

  it("matches what checkout will charge", () => {
    for (const item of priceList("KE")) {
      expect(item.price).toBe(priceText(quote(item.id, "KE")));
      expect(item.kind).toBe(PRODUCTS[item.id].kind);
    }
  });
});
