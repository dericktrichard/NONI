import type { MetadataRoute } from "next";
import { MEDIA_TYPES } from "@/config/media";
import { idolCategoryPath, rankingPath } from "@/lib/seo/ranking";

/** Public pages that always exist. Matchup pages are left out on purpose: any pair is a valid page. */
export const STATIC_PATHS = [
  "",
  "/leaderboard",
  "/matchups",
  "/play",
  "/idols",
  "/about",
  "/guide",
  "/faq",
  "/powerscaling",
  "/privacy",
  "/terms",
  "/content-policy",
  "/credits",
];

/** The sitemap standard allows 50,000 addresses; we stay well under it */
export const MAX_CHARACTERS = 5000;
export const MAX_IDOLS = 1000;
export const MAX_GROUPS = 200;

export interface SitemapGroups {
  /** Real world sports, by subcategory id */
  sports?: readonly string[];
  /** Idol categories, by id */
  idolCategories?: readonly string[];
}

const clean = (slugs: readonly string[], max: number) =>
  [...new Set(slugs.filter((slug) => slug.length > 0))].slice(0, max);

export function buildSitemap(
  base: string,
  slugs: readonly string[],
  idolSlugs: readonly string[] = [],
  groups: SitemapGroups = {},
): MetadataRoute.Sitemap {
  const unique = clean(slugs, MAX_CHARACTERS);
  return [
    ...STATIC_PATHS.map((path) => ({
      url: base + path,
      priority: path === "" ? 1 : 0.6,
    })),
    ...MEDIA_TYPES.map((media) => ({
      url: base + rankingPath(media),
      priority: 0.8,
    })),
    ...clean(groups.sports ?? [], MAX_GROUPS).map((id) => ({
      url: base + rankingPath("real-world", encodeURIComponent(id)),
      priority: 0.7,
    })),
    ...clean(groups.idolCategories ?? [], MAX_GROUPS).map((id) => ({
      url: base + idolCategoryPath(encodeURIComponent(id)),
      priority: 0.7,
    })),
    ...unique.map((slug) => ({
      url: base + "/characters/" + encodeURIComponent(slug),
      priority: 0.8,
    })),
    ...clean(idolSlugs, MAX_IDOLS).map((slug) => ({
      url: base + "/idols/" + encodeURIComponent(slug),
      priority: 0.7,
    })),
  ];
}
