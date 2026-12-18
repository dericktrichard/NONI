import { describe, expect, it } from "vitest";
import {
  addCounts,
  cleanCounts,
  groupRows,
  groupTotal,
  ledgerCounts,
  refundCounts,
  saleCounts,
} from "@/lib/glaze/counts";

describe("ledgerCounts", () => {
  it("counts bought Glaze made by a purchase", () => {
    expect(ledgerCounts({ source: "purchase", earnedChange: 0, boughtChange: 4000 })).toEqual({
      boughtIn: { purchase: 4000 },
    });
  });

  it("counts a lost stake as earned Glaze removed", () => {
    expect(ledgerCounts({ source: "play", earnedChange: -25, boughtChange: 0 })).toEqual({
      earnedOut: { play: 25 },
    });
  });

  it("keeps earned and bought apart when a spend uses both", () => {
    expect(ledgerCounts({ source: "bank", earnedChange: -30, boughtChange: -70 })).toEqual({
      earnedOut: { bank: 30 },
      boughtOut: { bank: 70 },
    });
  });

  it("counts nothing for a line that changes nothing", () => {
    expect(ledgerCounts({ source: "play", earnedChange: 0, boughtChange: 0 })).toEqual({});
  });
});

describe("sales and refunds", () => {
  it("counts a sale by pack, region, method and money", () => {
    expect(
      saleCounts({ product: "glaze-4000", currency: "KES", amount: 3000, region: "africa", channel: "mobile_money" }),
    ).toEqual({
      salesCount: { "glaze-4000": 1 },
      salesRegion: { africa: 1 },
      salesChannel: { mobile_money: 1 },
      revenue: { KES: 3000 },
      revenueChannel: { mobile_money: { KES: 3000 } },
    });
  });

  it("files an unknown payment method under unknown", () => {
    const counts = saleCounts({ product: "plus-60", currency: "USD", amount: 50, region: "world", channel: null });
    expect(counts.salesChannel).toEqual({ unknown: 1 });
  });

  it("counts a refund by pack and money", () => {
    expect(refundCounts({ product: "glaze-4000", currency: "USD", amount: 31 })).toEqual({
      refundCount: { "glaze-4000": 1 },
      refundMoney: { USD: 31 },
    });
  });
});

describe("adding counters", () => {
  it("adds numbers inside nested groups", () => {
    const sum = addCounts({ earnedIn: { daily: 20 }, revenue: { USD: 31 } }, { earnedIn: { daily: 5, top: 10 } });
    expect(sum).toEqual({ earnedIn: { daily: 25, top: 10 }, revenue: { USD: 31 } });
  });

  it("drops anything that is not a number or a map of numbers", () => {
    expect(cleanCounts({ day: "2026-12-18", a: { b: 2, c: "x", d: Number.NaN }, e: [1] })).toEqual({
      a: { b: 2 },
    });
  });

  it("lists a group biggest first and totals groups", () => {
    const counts = { earnedIn: { daily: 5, play: 50 }, boughtIn: { purchase: 4000 } };
    expect(groupRows(counts, "earnedIn")).toEqual([["play", 50], ["daily", 5]]);
    expect(groupTotal(counts, ["earnedIn", "boughtIn"])).toBe(4055);
    expect(groupRows(counts, "missing")).toEqual([]);
  });
});
