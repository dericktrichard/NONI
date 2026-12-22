import { describe, expect, it } from "vitest";
import { readLook } from "@/lib/profile/look";

const DAY = 24 * 60 * 60 * 1000;

describe("readLook and NONI Plus", () => {
  it("marks a person whose Plus has not ended", () => {
    expect(readLook({ plusUntil: Date.now() + DAY }).plus).toBe(true);
  });
  it("leaves the mark off once it has ended, or when there never was any", () => {
    expect("plus" in readLook({ plusUntil: Date.now() - DAY })).toBe(false);
    expect("plus" in readLook({ plusUntil: 0 })).toBe(false);
    expect("plus" in readLook({})).toBe(false);
    expect("plus" in readLook({ plusUntil: "soon" })).toBe(false);
  });
});
