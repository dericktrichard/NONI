import { describe, expect, it } from "vitest";
import { ACCENTS, ACCENT_IDS, accentColor, isAccent } from "@/lib/plus/accent";
import { readLook } from "@/lib/profile/look";

const DAY = 24 * 60 * 60 * 1000;

describe("accent palette", () => {
  it("has one hex colour for every id, with no repeats", () => {
    expect(ACCENTS.map((accent) => accent.id)).toEqual([...ACCENT_IDS]);
    expect(new Set(ACCENTS.map((accent) => accent.color)).size).toBe(ACCENTS.length);
    for (const accent of ACCENTS) expect(accent.color).toMatch(/^#[0-9a-f]{6}$/);
    expect(accentColor("teal")).toBe("#16a394");
  });
  it("accepts only ids from the palette", () => {
    expect(isAccent("rose")).toBe(true);
    expect(isAccent("red")).toBe(false);
    expect(isAccent(3)).toBe(false);
  });
});

describe("readLook with accent and mark", () => {
  const active = Date.now() + DAY;
  it("shows the accent only while Plus is active", () => {
    expect(readLook({ plusUntil: active, accent: "sky" }).accent).toBe("sky");
    expect("accent" in readLook({ plusUntil: Date.now() - DAY, accent: "sky" })).toBe(false);
    expect("accent" in readLook({ accent: "sky" })).toBe(false);
    expect("accent" in readLook({ plusUntil: active, accent: "red" })).toBe(false);
  });
  it("hides the Plus mark when the player turned it off, and keeps the accent", () => {
    const look = readLook({ plusUntil: active, plusMark: false, accent: "lime" });
    expect("plus" in look).toBe(false);
    expect(look.accent).toBe("lime");
  });
  it("shows the mark by default", () => {
    expect(readLook({ plusUntil: active }).plus).toBe(true);
  });
});
