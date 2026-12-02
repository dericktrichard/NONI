import type { MetadataRoute } from "next";

/** Public pages that always exist. Matchup pages are left out on purpose: any pair is a valid page. */
export const STATIC_PATHS = [
  "",
  "/leaderboard",
  "/matchups",
  "/play",
  "/about",
  "/privacy",
  "/terms",
  "/content-policy",
];

/** The sitemap standard allows 50,000 addresses; we stay well under it */
export const MAX_CHARACTERS = 5000;

export function buildSitemap(base: string, slugs: readonly string[]): MetadataRoute.Sitemap {
  const unique = [...new Set(slugs.filter((slug) => slug.length > 0))].slice(0, MAX_CHARACTERS);
  return [
    ...STATIC_PATHS.map((path) => ({
      url: base + path,
      priority: path === "" ? 1 : 0.6,
    })),
    ...unique.map((slug) => ({
      url: base + "/characters/" + encodeURIComponent(slug),
      priority: 0.8,
    })),
  ];
}
