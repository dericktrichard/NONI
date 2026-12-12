import { describe, expect, it } from "vitest";
import {
  BONUS_MAX,
  audienceOf,
  beliefOf,
  compareIdols,
  noniBonus,
  pointsOf,
  tierFor,
} from "@/lib/belief/rules";

describe("audienceOf", () => {
  it("takes the biggest platform in full and the others at a quarter", () => {
    expect(audienceOf([{ count: 1_000_000 }])).toBe(1_000_000);
    expect(audienceOf([{ count: 400 }, { count: 1000 }, { count: 200 }])).toBe(1150);
    expect(audienceOf([])).toBe(0);
  });
});

describe("pointsOf and tierFor", () => {
  it("adds 1,000 points for every tenfold", () => {
    expect(pointsOf(99_999)).toBe(5000);
    expect(pointsOf(999_999)).toBe(6000);
    expect(pointsOf(99_999_999)).toBe(8000);
  });

  it("changes tier exactly at the published cut-offs", () => {
    expect(tierFor(4999).name).toBe("Spark");
    expect(tierFor(5000).name).toBe("Rising");
    expect(tierFor(7699).name).toBe("Superstar");
    expect(tierFor(8400).name).toBe("Mythic");
  });
});

describe("noniBonus", () => {
  it("is zero with no favourites and never passes the cap", () => {
    expect(noniBonus(0)).toBe(0);
    expect(noniBonus(-5)).toBe(0);
    expect(noniBonus(1_000_000)).toBe(BONUS_MAX);
  });

  it("cannot lift a small star over a much bigger one", () => {
    const small = beliefOf([{ count: 5_000_000 }], 1_000_000);
    const big = beliefOf([{ count: 50_000_000 }], 0);
    expect(big.score).toBeGreaterThan(small.score);
  });
});

describe("compareIdols", () => {
  it("orders by score, then name, then slug", () => {
    const rows = [
      { score: 10, name: "Bea", slug: "bea" },
      { score: 12, name: "Zed", slug: "zed" },
      { score: 10, name: "Amy", slug: "amy" },
    ];
    expect([...rows].sort(compareIdols).map((row) => row.slug)).toEqual(["zed", "amy", "bea"]);
  });
});
