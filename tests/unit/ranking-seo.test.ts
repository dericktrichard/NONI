import { describe, expect, it } from "vitest";
import { MEDIA_TYPES } from "@/config/media";
import {
  rankingDescription,
  rankingHeading,
  rankingPath,
  rankingTitle,
} from "@/lib/seo/ranking";
import { buildSitemap } from "@/lib/seo/sitemap";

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
  it("uses one stable address per medium", () => {
    expect(rankingPath("live-action")).toBe("/ranking/live-action");
  });
});

describe("sitemap rankings", () => {
  it("lists one ranking page for every medium", () => {
    const urls = buildSitemap("https://n.example", []).map((e) => e.url);
    for (const media of MEDIA_TYPES) expect(urls).toContain(`https://n.example/ranking/${media}`);
  });
});
