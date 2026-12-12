import { describe, expect, it } from "vitest";
import { planIdolRanks, type RankRow } from "@/lib/belief/rank";

const row = (slug: string, count: number, patch: Partial<RankRow> = {}): RankRow => ({
  slug,
  name: slug,
  reach: [{ platform: "youtube", count, asOf: "2026-11-30", source: "https://example.com/a" }],
  favourites: 0,
  rank: null,
  score: null,
  ...patch,
});

describe("planIdolRanks", () => {
  it("ranks the biggest audience first and gives new idols no previous rank", () => {
    const updates = planIdolRanks([row("small", 1_000), row("big", 5_000_000)]);
    expect(updates.map((u) => [u.slug, u.fields.beliefRank])).toEqual([
      ["big", 1],
      ["small", 2],
    ]);
    expect(updates[0]?.fields).not.toHaveProperty("previousRank");
  });

  it("records where an idol was when it moves, and skips idols that did not change", () => {
    const first = planIdolRanks([row("a", 1_000_000), row("b", 100_000)]);
    const stored = first.map((u) => ({ slug: u.slug, rank: u.fields.beliefRank as number, score: u.fields.score as number }));
    const same = planIdolRanks([
      row("a", 1_000_000, stored[0]),
      row("b", 100_000, stored[1]),
    ]);
    expect(same).toEqual([]);

    const flipped = planIdolRanks([
      row("a", 1_000, { rank: 1, score: stored[0]!.score }),
      row("b", 100_000, { rank: 2, score: stored[1]!.score }),
    ]);
    expect(flipped.find((u) => u.slug === "b")?.fields).toMatchObject({ beliefRank: 1, previousRank: 2 });
  });
});
