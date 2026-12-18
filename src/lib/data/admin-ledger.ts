import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

const LIMIT = 30;

/** Firebase ids are letters and digits, so nothing else is ever used to open a document */
export const UID = /^[A-Za-z0-9_-]{6,128}$/;

export interface LedgerRow {
  id: string;
  at: number;
  amount: number;
  reason: string;
  /** Lines from before the source was recorded have none */
  source: string | null;
  ref: string | null;
  earnedChange: number | null;
  boughtChange: number | null;
  balanceAfter: number | null;
}

export interface UserLedger {
  handle: string | null;
  earned: number;
  bought: number;
  entries: LedgerRow[];
}

const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);
const textOrNull = (value: unknown): string | null => (typeof value === "string" ? value : null);

/** The last 30 Glaze lines of one account, for looking into a balance. 31 reads at most. */
export async function userLedger(uid: string): Promise<UserLedger | null> {
  const userRef = adminDb().collection(COL.users).doc(uid);
  const [user, snap] = await Promise.all([
    userRef.get(),
    userRef.collection("ledger").orderBy("createdAt", "desc").limit(LIMIT).get(),
  ]);
  if (!user.exists) return null;

  return {
    handle: textOrNull(user.get("handle")),
    earned: numberOrNull(user.get("glaze")) ?? 0,
    bought: numberOrNull(user.get("bought")) ?? 0,
    entries: snap.docs.map((doc) => {
      const created = doc.get("createdAt") as { toMillis?: () => number } | undefined;
      return {
        id: doc.id,
        at: typeof created?.toMillis === "function" ? created.toMillis() : 0,
        amount: numberOrNull(doc.get("amount")) ?? 0,
        reason: textOrNull(doc.get("reason")) ?? "",
        source: textOrNull(doc.get("source")),
        ref: textOrNull(doc.get("ref")),
        earnedChange: numberOrNull(doc.get("earnedChange")),
        boughtChange: numberOrNull(doc.get("boughtChange")),
        balanceAfter: numberOrNull(doc.get("balanceAfter")),
      };
    }),
  };
}
