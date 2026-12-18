import { SLUG_RE } from "@/lib/firebase/paths";
import { buildSearchKeys } from "@/lib/search-keys";

export type ListTab = "rank" | "drafts";

/** The one search term the index can answer: the longest start of the first word, at least 2 letters */
export const searchKeyOf = (q: string): string | null =>
  buildSearchKeys([q.trim().split(/\s+/)[0] ?? ""]).at(-1) ?? null;

/** A search always runs over the ranked list, so a typed term wins over the Drafts tab */
export const tabOf = (tab: string | undefined, key: string | null): ListTab =>
  key === null && tab === "drafts" ? "drafts" : "rank";

/** Where the next page starts. Anything that is not a rank or a slug is dropped, never sent to the database. */
export function cursorOf(tab: ListTab, after: string | null | undefined): string | number | null {
  if (!after) return null;
  if (tab === "drafts") return after.length <= 80 && SLUG_RE.test(after) ? after : null;
  return /^\d{1,9}$/.test(after) ? Number(after) : null;
}
