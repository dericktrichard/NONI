import { mulberry32 } from "@/lib/play/game";

const DAY_MS = 86_400_000;

export function dayNumber(date: Date): number {
  return Math.floor(date.getTime() / DAY_MS);
}

export function currentDay(): number {
  return dayNumber(new Date());
}

/** Two different indexes below `count` for a given day, or null when fewer than two exist.
 * Seeded by the day, so everyone sees the same pair, but the pair is a real draw: it does not
 * walk down the list, and it changes whenever characters are added or re-ranked. */
export function dailyPair(count: number, day: number): [number, number] | null {
  if (count < 2) return null;
  const rng = mulberry32(Math.imul(day ^ 0x9e3779b9, 2654435761) >>> 0);
  const first = Math.floor(rng() * count);
  let second = Math.floor(rng() * (count - 1));
  if (second >= first) second += 1;
  return [first, second];
}

/** The day's pair drawn from the first `poolSize` items */
export function pickPair<T>(
  items: readonly T[],
  day: number,
  poolSize = 30,
): [T, T] | null {
  const pool = items.slice(0, poolSize);
  const pair = dailyPair(pool.length, day);
  const first = pair ? pool[pair[0]] : undefined;
  const second = pair ? pool[pair[1]] : undefined;
  return first !== undefined && second !== undefined ? [first, second] : null;
}
