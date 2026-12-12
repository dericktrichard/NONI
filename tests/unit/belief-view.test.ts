import { describe, expect, it } from "vitest";
import { formatAudience, readReach, toIdolSummary, toIdolView } from "@/lib/belief/view";

const reach = {
  platform: "youtube",
  count: 1_200_000,
  asOf: "2026-11-30",
  source: "https://example.com/a",
};
const data = {
  name: "Test Star",
  categoryId: "solo-singers",
  categoryName: "Solo singers",
  tier: "Beloved",
  tierIndex: 2,
  score: 6100,
  audience: 1_200_000,
  beliefRank: 3,
  previousRank: 5,
  reach: [reach],
};

describe("toIdolSummary", () => {
  it("reads a ranked idol and the places it moved", () => {
    expect(toIdolSummary("test-star", data)).toMatchObject({ rank: 3, trend: 2, tier: "Beloved" });
  });

  it("skips drafts and unranked idols", () => {
    expect(toIdolSummary("x", { ...data, draft: true })).toBeNull();
    expect(toIdolSummary("x", { ...data, beliefRank: undefined })).toBeNull();
  });
});

describe("readReach", () => {
  it("keeps good entries and drops the rest", () => {
    const bad = [
      { ...reach, platform: "myspace" },
      { ...reach, source: "http://example.com" },
      { ...reach, count: "5" },
      null,
    ];
    expect(readReach([reach, ...bad])).toEqual([reach]);
    expect(readReach("nope")).toEqual([]);
  });
});

describe("toIdolView", () => {
  it("adds the reach and the points", () => {
    expect(toIdolView("test-star", { ...data, points: 6000, bonus: 100 })?.reach).toEqual([reach]);
  });
});

describe("formatAudience", () => {
  it("shortens big numbers", () => {
    expect(formatAudience(999)).toBe("999");
    expect(formatAudience(12_300)).toBe("12.3K");
    expect(formatAudience(1_200_000)).toBe("1.2M");
    expect(formatAudience(250_000_000)).toBe("250M");
    expect(formatAudience(1_500_000_000)).toBe("1.5B");
  });
});
