import type { MetadataRoute } from "next";
import { fetchIdolCategories } from "@/lib/data/idol-categories";
import { fetchSubcategories } from "@/lib/data/subcategories";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { MAX_CHARACTERS, MAX_IDOLS, buildSitemap } from "@/lib/seo/sitemap";
import { siteUrl } from "@/lib/seo/site-url";

/** Rebuilt at most every 6 hours: one cheap read per character, about four times a day. */
export const revalidate = 21600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: string[] = [];
  try {
    const snapshot = await adminDb()
      .collection(COL.characters)
      .select("draft")
      .limit(MAX_CHARACTERS)
      .get();
    slugs = snapshot.docs.filter((doc) => doc.get("draft") !== true).map((doc) => doc.id);
  } catch (error) {
    console.error("sitemap failed", error);
  }
  let idols: string[] = [];
  try {
    // Only ranked idols have a rank, so drafts never appear here
    const snapshot = await adminDb()
      .collection(COL.idols)
      .orderBy("beliefRank", "asc")
      .select()
      .limit(MAX_IDOLS)
      .get();
    idols = snapshot.docs.map((doc) => doc.id);
  } catch (error) {
    console.error("sitemap idols failed", error);
  }
  let sports: string[] = [];
  try {
    sports = (await fetchSubcategories("real-world")).map((sport) => sport.id);
  } catch (error) {
    console.error("sitemap sports failed", error);
  }
  let idolCategories: string[] = [];
  try {
    idolCategories = (await fetchIdolCategories()).map((category) => category.id);
  } catch (error) {
    console.error("sitemap idol categories failed", error);
  }
  return buildSitemap(siteUrl(), slugs, idols, { sports, idolCategories });
}
