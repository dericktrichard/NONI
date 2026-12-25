import { FieldValue, type DocumentReference, type Transaction } from "firebase-admin/firestore";
import { ledgerCounts } from "@/lib/glaze/counts";
import { bumpEconomy } from "@/lib/glaze/economy";

export const LEDGER_SOURCES = [
  "play",
  "daily",
  "milestone",
  "top",
  "purchase",
  "welcome",
  "refund",
  "bank",
  "flair",
  "banner",
  "music",
  "spend",
] as const;
export type LedgerSource = (typeof LEDGER_SOURCES)[number];

export interface LedgerLine {
  /** The document id. It is named after the thing it records, so a retry cannot write it twice. */
  id: string;
  amount: number;
  /** What was asked for before any limit, the same as the amount unless said otherwise */
  wanted?: number;
  stake?: number;
  reason: string;
  balanceAfter: number;
  source: LedgerSource;
  /** The order, battle or character this line belongs to */
  ref?: string;
  /** Signed change to each balance, so earned and bought Glaze can always be told apart */
  earnedChange: number;
  boughtChange: number;
}

/** The one place a ledger line is written, inside the same transaction that moves the balance */
export function writeLedger(tx: Transaction, userRef: DocumentReference, line: LedgerLine): void {
  tx.set(userRef.collection("ledger").doc(line.id), {
    amount: line.amount,
    wanted: line.wanted ?? line.amount,
    stake: line.stake ?? 0,
    reason: line.reason,
    balanceAfter: line.balanceAfter,
    source: line.source,
    ...(line.ref ? { ref: line.ref } : {}),
    earnedChange: line.earnedChange,
    boughtChange: line.boughtChange,
    createdAt: FieldValue.serverTimestamp(),
  });
  bumpEconomy(tx, userRef.firestore, ledgerCounts(line));
}
