import type { MetadataRoute } from "next";

/** Areas that should never be crawled: staff pages, the API, people's profiles and the battle game. */
export const PRIVATE_PATHS = ["/admin", "/api/", "/u/", "/battle"];

/** Preview deployments are closed to crawlers entirely, so unfinished work never shows up in search. */
export function robotsRules(base: string, closed: boolean): MetadataRoute.Robots {
  if (closed) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: base + "/sitemap.xml",
  };
}
