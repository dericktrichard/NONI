import { describe, expect, it } from "vitest";
import { DOUBT, doubtPenalty, doubtShare } from "@/lib/belief/doubt";
import { beliefOf } from "@/lib/belief/rules";

describe("doubtShare", () => {
  it("starts at zero and is diluted by the prior", () => {
    expect(doubtShare(0, 0)).toBe(0);
    expect(doubtShare(0, DOUBT.prior)).toBe(0.5);
    expect(doubtShare(0, 1_000_000)).toBeLessThan(1);
  });
  it("falls as favourites grow", () => {
    expect(doubtShare(100, 10)).toBeLessThan(doubtShare(0, 10));
  });
});

describe("doubtPenalty", () => {
  it("is zero without doubt and never passes the cap", () => {
    expect(doubtPenalty(7000, 50, 0)).toBe(0);
    expect(doubtPenalty(7000, 0, 1_000_000)).toBeLessThanOrEqual(7000 * DOUBT.cap);
    expect(doubtPenalty(7000, 0, 1000)).toBe(1373);
  });
});

describe("beliefOf with doubt", () => {
  const reach = [{ count: 1_000_000 }];
  it("is unchanged without doubt and lower with it", () => {
    expect(beliefOf(reach, 10, 0)).toEqual(beliefOf(reach, 10));
    expect(beliefOf(reach, 10, 500).score).toBeLessThan(beliefOf(reach, 10).score);
  });
});
