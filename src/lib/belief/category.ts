import type { IdolSummary } from "@/lib/belief/view";

/** The idols of one category, in rank order, with the category's name. Null when there are none. */
export function categoryOf(
  all: readonly IdolSummary[],
  id: string,
): { name: string; items: IdolSummary[] } | null {
  const items = all.filter((item) => item.categoryId === id);
  const first = items[0];
  return first ? { name: first.categoryName, items } : null;
}
