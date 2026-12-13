export const AURA = {
  max: 10,
  /** Votes a character needs before it gets a score and a place */
  minVotes: 5,
  /** A new character starts near the bottom, so a handful of votes cannot put it first */
  priorMean: 2,
  priorWeight: 5,
} as const;

export interface Tally {
  sum: number;
  count: number;
}

/** Replaces a person's earlier vote, if they had one, with the new one */
export function applyVote(previous: number | null, next: number, tally: Tally): Tally {
  return {
    sum: Math.max(0, tally.sum - (previous ?? 0) + next),
    count: tally.count + (previous === null ? 1 : 0),
  };
}

/** Takes a person's vote back out, for example when they delete their account */
export function removeVote(value: number, tally: Tally): Tally {
  return { sum: Math.max(0, tally.sum - value), count: Math.max(0, tally.count - 1) };
}

/** Average vote pulled toward the prior while votes are few. Null until there are enough votes. */
export function auraScore(tally: Tally): number | null {
  if (tally.count < AURA.minVotes) return null;
  const score =
    (tally.sum + AURA.priorMean * AURA.priorWeight) / (tally.count + AURA.priorWeight);
  return Math.round(score * 100) / 100;
}
