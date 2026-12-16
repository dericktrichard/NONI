import "server-only";
import type { IdolSummary } from "@/lib/belief/view";
import { fetchIdolPage } from "@/lib/data/idols";
import { PAGE, type Page } from "@/lib/paging/rules";

/**
 * One page of the idol ranking for the leaderboard: PAGE reads, not the whole board.
 * `after` is the rank of the last idol already shown, so the pages never overlap or skip.
 */
export async function getIdolLeaderPage(
  after = 0,
  limit = PAGE,
): Promise<Page<IdolSummary, number>> {
  try {
    return await fetchIdolPage(after, limit);
  } catch (error) {
    console.error("idol leaders failed", error);
    return { items: [], next: null };
  }
}
