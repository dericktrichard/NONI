import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { COL } from "@/lib/firebase/paths";
import { GLAZE } from "@/lib/glaze/rules";
import { writeLedger } from "@/lib/glaze/ledger";
import { PLUS, extendUntil } from "@/lib/plus/rules";

export interface Grant {
  until: number;
  /** The one-time welcome Glaze was added by this grant */
  welcome: boolean;
}

/**
 * What a grant changes on an account. Shared by the admin script and by payments, so a purchase and a
 * gift behave the same way.
 */
export function planGrant(
  data: { plusUntil?: unknown; plusWelcome?: unknown; glaze?: unknown; bought?: unknown },
  now: number,
  days: number,
): { until: number; welcome: boolean; earned: number; bought: number } {
  return {
    until: extendUntil(data.plusUntil, now, days),
    welcome: data.plusWelcome !== true,
    earned: typeof data.glaze === "number" ? data.glaze : GLAZE.start,
    bought: typeof data.bought === "number" ? data.bought : 0,
  };
}

/**
 * Starts or extends Plus. Used by the admin script now and by payments later.
 * The welcome Glaze is added once per account, whatever the number of grants.
 */
export async function grantPlus(
  db: Firestore,
  uid: string,
  days: number,
  now = Date.now(),
): Promise<Grant> {
  const userRef = db.collection(COL.users).doc(uid);
  const entryRef = userRef.collection("ledger").doc("plus-welcome");

  return db.runTransaction(async (tx) => {
    const user = await tx.get(userRef);
    if (!user.exists)
      throw new Error("That account has no profile yet. They must sign in once.");

    const { until, welcome, earned, bought } = planGrant(user.data() ?? {}, now, days);

    tx.set(
      userRef,
      {
        plusUntil: until,
        ...(welcome ? { plusWelcome: true, bought: bought + PLUS.welcomeBought } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    if (welcome)
      writeLedger(tx, userRef, {
        id: entryRef.id,
        amount: PLUS.welcomeBought,
        reason: "plus welcome",
        balanceAfter: earned + bought + PLUS.welcomeBought,
        source: "welcome",
        earnedChange: 0,
        boughtChange: PLUS.welcomeBought,
      });

    return { until, welcome };
  });
}

export async function endPlus(db: Firestore, uid: string): Promise<void> {
  await db.collection(COL.users).doc(uid).set({ plusUntil: 0 }, { merge: true });
}
