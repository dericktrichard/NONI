import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import type { Counts } from "@/lib/glaze/counts";
import { dayKey } from "@/lib/glaze/rules";

export const ECONOMY = "economy";
/** Counters are spread over a few documents a day, so a busy day never waits on one document */
export const SHARDS = 4;

function increments(counts: Counts): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(counts).map(([key, value]) => [
      key,
      typeof value === "number" ? FieldValue.increment(value) : increments(value),
    ]),
  );
}

/**
 * Adds to today's counters inside the transaction that moved the Glaze or the money. It only writes,
 * never reads, so it cannot make a transaction retry, and it commits or fails together with it.
 */
export function bumpEconomy(tx: Transaction, db: Firestore, counts: Counts, now = new Date()): void {
  if (Object.keys(counts).length === 0) return;
  const day = dayKey(now);
  const shard = Math.floor(Math.random() * SHARDS);
  tx.set(db.collection(ECONOMY).doc(`${day}-${shard}`), { day, ...increments(counts) }, { merge: true });
}
