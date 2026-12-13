/**
 * Doubt: the opposite of belief. Players can doubt an idol, and it can lower the score,
 * but never by more than the cap. Pure code, so the same numbers always give the same result.
 */
export const DOUBT = {
  /** Most that doubt can take off belief: 20% */
  cap: 0.2,
  /** Doubt only counts for much once there are plenty of NONI votes. Early votes are diluted by this. */
  prior: 20,
  /** Doubts or withdrawals one person can make a day */
  daily: 5,
} as const;

/** The share of NONI votes that doubt, from 0 up to but never reaching 1 */
export function doubtShare(favourites: number, doubts: number): number {
  const against = Math.max(0, doubts);
  return against / (against + Math.max(0, favourites) + DOUBT.prior);
}

/** Points taken off belief. Never more than the cap times the score it applies to. */
export function doubtPenalty(base: number, favourites: number, doubts: number): number {
  return Math.round(Math.max(0, base) * DOUBT.cap * doubtShare(favourites, doubts));
}
