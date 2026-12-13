import { describe, expect, it } from "vitest";
import { applyVote, auraScore, removeVote } from "@/lib/aura/rules";
import { auraSchema } from "@/lib/validation/aura";

describe("applyVote", () => {
  it("adds a first vote and replaces an earlier one", () => {
    expect(applyVote(null, 7, { sum: 0, count: 0 })).toEqual({ sum: 7, count: 1 });
    expect(applyVote(7, 3, { sum: 10, count: 2 })).toEqual({ sum: 6, count: 2 });
  });
});

describe("removeVote", () => {
  it("undoes a vote and never goes below zero", () => {
    expect(removeVote(7, { sum: 10, count: 2 })).toEqual({ sum: 3, count: 1 });
    expect(removeVote(7, { sum: 0, count: 0 })).toEqual({ sum: 0, count: 0 });
  });
});

describe("auraScore", () => {
  it("is empty until there are enough votes, then pulls toward the prior", () => {
    expect(auraScore({ sum: 40, count: 4 })).toBeNull();
    expect(auraScore({ sum: 50, count: 5 })).toBe(6);
    expect(auraScore({ sum: 1000, count: 100 })).toBe(9.62);
  });
  it("does not let a few perfect votes beat many strong ones", () => {
    const few = auraScore({ sum: 50, count: 5 }) ?? 0;
    const many = auraScore({ sum: 900, count: 100 }) ?? 0;
    expect(many).toBeGreaterThan(few);
  });
});

describe("auraSchema", () => {
  it("takes whole points from 0 to 10 and nothing else", () => {
    expect(auraSchema.safeParse({ characterId: "goku", value: 0 }).success).toBe(true);
    expect(auraSchema.safeParse({ characterId: "goku", value: 10 }).success).toBe(true);
    expect(auraSchema.safeParse({ characterId: "goku", value: 11 }).success).toBe(false);
    expect(auraSchema.safeParse({ characterId: "goku", value: 2.5 }).success).toBe(false);
    expect(auraSchema.safeParse({ characterId: "goku", value: 3, extra: 1 }).success).toBe(false);
  });
});
