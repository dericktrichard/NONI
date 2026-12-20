import { describe, expect, it } from "vitest";
import { bannerView } from "@/lib/plus/banner";

const NOW = 1_700_000_000_000;
const DAY = 24 * 60 * 60 * 1000;
const base = {
  plusUntil: NOW + 10 * DAY,
  homeBanner: undefined,
  bannerUntil: undefined,
  bannerUrl: "https://img.example/banner.webp",
};

describe("bannerView", () => {
  it("is off for an account that never used it", () => {
    expect(bannerView(base, NOW)).toEqual({ on: false, showing: false });
  });

  it("shows when the switch is on, Plus is active and there is an image", () => {
    expect(bannerView({ ...base, homeBanner: true }, NOW)).toEqual({ on: true, showing: true });
  });

  it("keeps a banner paid for under the old rule until the switch is first used", () => {
    expect(bannerView({ ...base, bannerUntil: NOW + DAY }, NOW)).toEqual({ on: true, showing: true });
    expect(bannerView({ ...base, bannerUntil: NOW - DAY }, NOW)).toEqual({ on: false, showing: false });
  });

  it("lets the switch beat an old paid period", () => {
    expect(bannerView({ ...base, homeBanner: false, bannerUntil: NOW + DAY }, NOW)).toEqual({
      on: false,
      showing: false,
    });
  });

  it("stops showing when Plus ends or the image is gone, and keeps the switch setting", () => {
    expect(bannerView({ ...base, homeBanner: true, plusUntil: NOW - 1 }, NOW)).toEqual({ on: true, showing: false });
    expect(bannerView({ ...base, homeBanner: true, bannerUrl: null }, NOW)).toEqual({ on: true, showing: false });
    expect(bannerView({ ...base, homeBanner: true, plusUntil: undefined }, NOW).showing).toBe(false);
  });

  it("ignores values that are not booleans", () => {
    expect(bannerView({ ...base, homeBanner: "yes" }, NOW).on).toBe(false);
  });
});
