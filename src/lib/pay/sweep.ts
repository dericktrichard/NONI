/** When the daily check of open orders settles, waits for, or closes an order */
export const SWEEP = {
  /** A buyer may still be paying, so newer orders are left alone */
  minAgeMs: 10 * 60_000,
  /** An order nobody paid in a week is closed as failed (it is still settled if Paystack ever says paid) */
  expireMs: 7 * 24 * 60 * 60_000,
  /** Orders checked per run, oldest first */
  limit: 25,
} as const;

export type SweepAction = "skip" | "settle" | "expire" | "wait";

export function sweepAction(ageMs: number, paid: boolean): SweepAction {
  if (ageMs < SWEEP.minAgeMs) return "skip";
  if (paid) return "settle";
  return ageMs > SWEEP.expireMs ? "expire" : "wait";
}
