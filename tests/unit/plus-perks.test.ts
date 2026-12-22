import { describe, expect, it } from "vitest";
import { FAVOURITES_BASE, favouriteLimit, favouriteLimitText } from "@/lib/favourites/limit";
import { PIN_LIMIT, cleanPins, orderRails, pinLimit, togglePins } from "@/lib/home/pins";
import { PLUS_PERKS } from "@/lib/plus/rules";

const FIVE = ["media-anime", "media-manga", "media-comic", "media-novel", "media-manhwa"];

describe("Plus pins", () => {
  it("allows more than the free limit, and the same rules for the rest", () => {
    expect(PLUS_PERKS.pins).toBeGreaterThan(PIN_LIMIT);
    expect(pinLimit(false)).toBe(PIN_LIMIT);
    expect(pinLimit(true)).toBe(PLUS_PERKS.pins);
  });
  it("keeps four stored pins for Plus and two for everyone else", () => {
    expect(cleanPins(FIVE, pinLimit(true))).toEqual(FIVE.slice(0, 4));
    expect(cleanPins(FIVE)).toEqual(FIVE.slice(0, 2));
  });
  it("lets Plus pin a third and fourth rail but not a fifth", () => {
    const limit = pinLimit(true);
    expect(togglePins(FIVE.slice(0, 2), FIVE[2]!, limit)).toEqual(FIVE.slice(0, 3));
    expect(togglePins(FIVE.slice(0, 3), FIVE[3]!, limit)).toEqual(FIVE.slice(0, 4));
    expect(togglePins(FIVE.slice(0, 4), FIVE[4]!, limit)).toBeNull();
    expect(togglePins(FIVE.slice(0, 2), FIVE[2]!)).toBeNull();
  });
  it("puts four pinned rails first for Plus", () => {
    const rails = [{ id: "top" }, ...FIVE.map((id) => ({ id }))];
    const ids = orderRails(rails, FIVE, 4).map((rail) => rail.id);
    expect(ids.slice(0, 4)).toEqual(FIVE.slice(0, 4));
    expect(ids[4]).toBe("top");
  });
});

describe("Plus favourites", () => {
  it("raises the limit for Plus", () => {
    expect(favouriteLimit(false)).toBe(FAVOURITES_BASE);
    expect(favouriteLimit(true)).toBe(PLUS_PERKS.favourites);
    expect(PLUS_PERKS.favourites).toBeGreaterThan(FAVOURITES_BASE);
  });
  it("tells a free reader what Plus allows, and a member just the limit", () => {
    expect(favouriteLimitText(false, "characters")).toBe(
      "You can favourite up to 50 characters. NONI Plus raises this to 100.",
    );
    expect(favouriteLimitText(true, "characters or idols")).toBe(
      "You can favourite up to 100 characters or idols.",
    );
  });
});
