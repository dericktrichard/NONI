import "server-only";
import { memoAsync } from "@/lib/cache/memo";
import type { IdolSummary } from "@/lib/belief/view";
import { fetchIdolBoard } from "@/lib/data/idols";
import { PAGE, type Page } from "@/lib/paging/rules";

const KEEP_MS = 60_000;

const board = memoAsync(KEEP_MS, fetchIdolBoard);

/** One page of the idol ranking for the leaderboard. The board is read once a minute and sliced here. */
export async function getIdolLeaderPage(
  offset = 0,
  limit = PAGE,
): Promise<Page<IdolSummary, number>> {
  try {
    const all = await board();
    const end = offset + limit;
    return { items: all.slice(offset, end), next: end < all.length ? end : null };
  } catch (error) {
    console.error("idol leaders failed", error);
    return { items: [], next: null };
  }
}
