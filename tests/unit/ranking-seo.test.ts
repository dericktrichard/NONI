import { describe, expect, it } from "vitest";
import { MEDIA_TYPES } from "@/config/media";
import { categoryOf } from "@/lib/belief/category";
import type { IdolSummary } from "@/lib/belief/view";
import {
  idolCategoryDescription,
  idolCategoryPath,
  idolCategoryTitle,
  rankingDescription,
  rankingHeading,
  rankingPath,
  rankingTitle,
  sportDescription,
  sportHeading,
  sportTitle,
} from "@/lib/seo/ranking";
import { MAX_GROUPS, buildSitemap } from "@/lib/seo/sitemap";

describe("ranking page text", () => {
  it("gives every medium its own heading and title, short enough for a search result", () => {
    const titles = MEDIA_TYPES.map((media) => rankingTitle(media));
    expect(new Set(titles).size).toBe(MEDIA_TYPES.length);
    expect(new Set(MEDIA_TYPES.map((media) => rankingHeading(media))).size).toBe(
      MEDIA_TYPES.length,
    );
    for (const title of titles) expect(title.length).toBeLessThanOrEqual(70);
  });
  it("describes the page with the count, and still reads well with none", () => {
    expect(rankingDescription("anime", 50)).toContain("top 50");
    expect(rankingDescription("anime", 0)).toContain("See the ranking");
    for (const media of MEDIA_TYPES)
      expect(rankingDescription(media, 50).length).toBeLessThanOrEqual(160);
  });
  it("uses one stable address per medium and per category", () => {
    expect(rankingPath("live-action")).toBe("/ranking/live-action");
    expect(rankingPath("real-world", "football")).toBe("/ranking/real-world/football");
    expect(idolCategoryPath("singers")).toBe("/idols/category/singers");
  });
});

describe("sport and idol category text", () => {
  it("names the sport in the heading, title and description", () => {
    expect(sportHeading("Boxing")).toBe("Boxing power rankings");
    expect(sportTitle("Snooker and darts")).toContain("Snooker and darts");
    expect(sportTitle("Snooker and darts").length).toBeLessThanOrEqual(70);
    expect(sportDescription("Boxing", 12)).toContain("top 12");
    expect(sportDescription("Boxing", 0)).toContain("See the ranking");
  });
  it("names the idol category and keeps the description a sentence", () => {
    expect(idolCategoryTitle("Singers")).toBe("Top Singers: celebrity ranking by audience");
    expect(idolCategoryDescription("Singers", 9)).toContain("top 9.");
    expect(idolCategoryDescription("Singers", 0)).toContain("See the ranking.");
    expect(idolCategoryDescription("Singers", 9).length).toBeLessThanOrEqual(200);
  });
});

const idol = (id: string, categoryId: string, categoryName: string): IdolSummary => ({
  id,
  name: id,
  categoryId,
  categoryName,
  tier: "Star",
  tierIndex: 3,
  score: 1,
  audience: 1,
  rank: 1,
  trend: 0,
  imageUrl: null,
});

describe("categoryOf", () => {
  const all = [idol("a", "singers", "Singers"), idol("b", "athletes", "Athletes"), idol("c", "singers", "Singers")];
  it("keeps the rank order of one category and names it", () => {
    const found = categoryOf(all, "singers");
    expect(found?.name).toBe("Singers");
    expect(found?.items.map((item) => item.id)).toEqual(["a", "c"]);
  });
  it("is null for an unknown category", () => {
    expect(categoryOf(all, "chefs")).toBeNull();
    expect(categoryOf([], "singers")).toBeNull();
  });
});

describe("sitemap rankings", () => {
  it("lists one ranking page for every medium", () => {
    const urls = buildSitemap("https://n.example", []).map((e) => e.url);
    for (const media of MEDIA_TYPES) expect(urls).toContain(`https://n.example/ranking/${media}`);
  });
  it("lists each sport and idol category once, and skips empty ones", () => {
    const urls = buildSitemap("https://n.example", [], [], {
      sports: ["football", "football", "", "boxing"],
      idolCategories: ["singers", ""],
    }).map((e) => e.url);
    expect(urls.filter((u) => u.endsWith("/ranking/real-world/football"))).toHaveLength(1);
    expect(urls).toContain("https://n.example/ranking/real-world/boxing");
    expect(urls).toContain("https://n.example/idols/category/singers");
    expect(urls.some((u) => u.endsWith("/real-world/"))).toBe(false);
    expect(urls.some((u) => u.endsWith("/category/"))).toBe(false);
  });
  it("has none of them when none are given, and caps them", () => {
    const plain = buildSitemap("https://n.example", []).map((e) => e.url);
    expect(plain.some((u) => u.includes("/ranking/real-world/"))).toBe(false);
    expect(plain.some((u) => u.includes("/idols/category/"))).toBe(false);
    const many = Array.from({ length: MAX_GROUPS + 5 }, (_, i) => "s" + i);
    const urls = buildSitemap("https://n.example", [], [], { sports: many }).map((e) => e.url);
    expect(urls.filter((u) => u.includes("/ranking/real-world/"))).toHaveLength(MAX_GROUPS);
  });
});
