import "server-only";
import { categoryOf } from "@/lib/belief/category";
import type { IdolSummary } from "@/lib/belief/view";
import { fetchIdolBoard } from "@/lib/data/idols";
import { SLUG_RE } from "@/lib/firebase/paths";
import { groupSubcategories, type Subcategory } from "@/lib/explore/subcategories";

const KEEP_MS = 10 * 60_000;

let kept: { at: number; items: IdolSummary[] } | null = null;

/** One board read per ten minutes however many category pages are asked for. An empty answer is never kept. */
async function board(): Promise<IdolSummary[]> {
  const now = Date.now();
  if (kept && now - kept.at < KEEP_MS) return kept.items;
  const items = await fetchIdolBoard();
  if (items.length > 0) kept = { at: now, items };
  return items;
}

export async function fetchIdolCategories(): Promise<Subcategory[]> {
  const all = await board();
  return groupSubcategories(
    all.map((item) => ({ verseId: item.categoryId, verseName: item.categoryName })),
  ).filter((category) => category.id);
}

/** Null for an unknown category. Throws when the board cannot be read, so a failure is never cached as a 404. */
export async function fetchIdolCategory(
  id: string,
): Promise<{ name: string; items: IdolSummary[] } | null> {
  if (id.length > 80 || !SLUG_RE.test(id)) return null;
  const all = await board();
  if (all.length === 0) throw new Error("Idol board unavailable");
  return categoryOf(all, id);
}
