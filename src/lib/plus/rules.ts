export const PLUS = {
  /** Spend-only Glaze added once, when Plus first starts */
  welcomeBought: 1000,
  /** Daily limits while Plus is active. The daily winnings cap is the same for everyone. */
  limits: { practiceCap: 30, stakesPerDay: 3, climbRuns: 4 },
} as const;

/** Higher limits while Plus is active. They change nobody's ranking and move no Glaze. */
export const PLUS_PERKS = {
  /** Home rails that can be pinned (everyone else: see PIN_LIMIT) */
  pins: 4,
  /** Characters and idols that can be favourited together (everyone else: see FAVOURITES_BASE) */
  favourites: 100,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/** True while an expiry time (in ms) is still in the future */
export const isActive = (until: unknown, now: number): until is number =>
  typeof until === "number" && until > now;

/** The new expiry after adding days. Time left on an active period is kept. */
export function extendUntil(current: unknown, now: number, days: number): number {
  const base = isActive(current, now) ? current : now;
  return base + days * DAY_MS;
}
