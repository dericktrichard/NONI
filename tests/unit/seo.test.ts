import { describe, expect, it } from "vitest";
import { robotsRules } from "@/lib/seo/robots";
import { siteUrl } from "@/lib/seo/site-url";
import { MAX_CHARACTERS, MAX_IDOLS, buildSitemap } from "@/lib/seo/sitemap";

describe("siteUrl", () => {
  it("strips trailing slashes and falls back to localhost", () => {
    expect(siteUrl("https://noni.example/")).toBe("https://noni.example");
    expect(siteUrl("https://noni.example//")).toBe("https://noni.example");
    expect(siteUrl("")).toBe("http://localhost:3000");
    expect(siteUrl(undefined)).toBe("http://localhost:3000");
  });
});

describe("robotsRules", () => {
  it("keeps private areas out and points to the sitemap", () => {
    const robots = robotsRules("https://noni.example", false);
    expect(robots.sitemap).toBe("https://noni.example/sitemap.xml");
    const rules = robots.rules as { disallow: string[] };
    expect(rules.disallow).toEqual(expect.arrayContaining(["/admin", "/api/", "/u/"]));
  });
  it("closes everything on previews", () => {
    const robots = robotsRules("https://x.vercel.app", true);
    expect(robots.rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(robots.sitemap).toBeUndefined();
  });
});

describe("buildSitemap", () => {
  it("lists public pages and characters, without matchups or profiles", () => {
    const urls = buildSitemap("https://noni.example", ["ada", "bob"]).map((e) => e.url);
    expect(urls).toContain("https://noni.example");
    expect(urls).toContain("https://noni.example/characters/ada");
    expect(urls.some((u) => u.includes("/matchups/"))).toBe(false);
    expect(urls.some((u) => u.includes("/u/"))).toBe(false);
  });
  it("removes duplicates and empty names, and encodes odd characters", () => {
    const urls = buildSitemap("https://n.example", ["a", "a", "", "b c"]).map((e) => e.url);
    expect(urls.filter((u) => u.endsWith("/characters/a"))).toHaveLength(1);
    expect(urls).toContain("https://n.example/characters/b%20c");
  });
  it("caps the number of characters", () => {
    const many = Array.from({ length: MAX_CHARACTERS + 10 }, (_, i) => "c" + i);
    const urls = buildSitemap("https://n.example", many).filter((e) => e.url.includes("/characters/"));
    expect(urls).toHaveLength(MAX_CHARACTERS);
  });
  it("lists the idol ranking and each idol once", () => {
    const urls = buildSitemap("https://n.example", ["a"], ["zed", "zed", ""]).map((e) => e.url);
    expect(urls).toContain("https://n.example/idols");
    expect(urls.filter((u) => u.endsWith("/idols/zed"))).toHaveLength(1);
    expect(urls.some((u) => u.endsWith("/idols/"))).toBe(false);
  });
  it("has no idol pages when there are none, and caps them", () => {
    expect(buildSitemap("https://n.example", ["a"]).some((e) => e.url.includes("/idols/"))).toBe(false);
    const many = Array.from({ length: MAX_IDOLS + 5 }, (_, i) => "i" + i);
    const urls = buildSitemap("https://n.example", [], many).filter((e) => e.url.includes("/idols/"));
    expect(urls).toHaveLength(MAX_IDOLS);
  });
});
