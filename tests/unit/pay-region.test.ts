import { describe, expect, it } from "vitest";
import { underpaid } from "@/lib/pay/catalog";

describe("underpaid", () => {
  it("flags a card from a dearer region than the price that was charged", () => {
    expect(underpaid("africa", "US")).toBe(true);
    expect(underpaid("africa", "GB")).toBe(true);
    expect(underpaid("world", "CA")).toBe(true);
  });

  it("accepts a card from the same or a cheaper region", () => {
    expect(underpaid("africa", "KE")).toBe(false);
    expect(underpaid("world", "GB")).toBe(false);
    expect(underpaid("americas", "KE")).toBe(false);
    expect(underpaid("americas", "US")).toBe(false);
  });

  it("does not judge a payment that reports no card country", () => {
    expect(underpaid("africa", null)).toBe(false);
    expect(underpaid("africa", undefined)).toBe(false);
  });
});
