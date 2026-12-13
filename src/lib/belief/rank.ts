import { beliefOf, compareIdols, type Reach } from "@/lib/belief/rules";

export interface RankRow {
  slug: string;
  name: string;
  reach: readonly Reach[];
  favourites: number;
  /** Players who doubt this idol. Missing counts as none. */
  doubts?: number;
  /** Place at the last recount, null when never ranked */
  rank: number | null;
  score: number | null;
}

export interface RankUpdate {
  slug: string;
  fields: Record<string, unknown>;
}

/** The whole field in order. Returns only the documents whose place or score changed. Pure: no clock, no database. */
export function planIdolRanks(rows: readonly RankRow[]): RankUpdate[] {
  const scored = rows
    .map((row) => ({ row, belief: beliefOf(row.reach, row.favourites, row.doubts ?? 0) }))
    .sort((a, b) =>
      compareIdols(
        { score: a.belief.score, name: a.row.name, slug: a.row.slug },
        { score: b.belief.score, name: b.row.name, slug: b.row.slug },
      ),
    );

  const updates: RankUpdate[] = [];
  scored.forEach(({ row, belief }, index) => {
    const rank = index + 1;
    if (row.rank === rank && row.score === belief.score) return;
    updates.push({
      slug: row.slug,
      fields: {
        ...belief,
        beliefRank: rank,
        ...(row.rank !== null && row.rank !== rank ? { previousRank: row.rank } : {}),
      },
    });
  });
  return updates;
}
