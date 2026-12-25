import { describe, expect, it } from "vitest";
import { MUSIC_SLOTS, cleanExtra, nextSlot, slotTotal } from "@/lib/music/slots";
import { musicSchema } from "@/lib/validation/music";

describe("music slots", () => {
  it("starts with the free slots and grows one at a time", () => {
    expect(slotTotal(0)).toBe(4);
    expect(slotTotal(3)).toBe(7);
    expect(nextSlot(0)).toBe(5);
    expect(nextSlot(3)).toBe(8);
  });

  it("stops at the maximum", () => {
    expect(slotTotal(16)).toBe(MUSIC_SLOTS.max);
    expect(nextSlot(16)).toBeNull();
    expect(slotTotal(99)).toBe(MUSIC_SLOTS.max);
  });

  it("ignores values that are not whole numbers", () => {
    for (const bad of [undefined, null, "3", -2, 1.5, Number.NaN]) {
      expect(cleanExtra(bad)).toBe(0);
    }
  });

  it("accepts only slots that can be bought", () => {
    expect(musicSchema.safeParse({ op: "buy", slot: 5 }).success).toBe(true);
    expect(musicSchema.safeParse({ op: "buy", slot: 20 }).success).toBe(true);
    for (const slot of [4, 21, 5.5, "5"])
      expect(musicSchema.safeParse({ op: "buy", slot }).success).toBe(false);
    expect(musicSchema.safeParse({ op: "buy", slot: 5, extra: 1 }).success).toBe(false);
    expect(musicSchema.safeParse({ op: "state" }).success).toBe(true);
  });
});
