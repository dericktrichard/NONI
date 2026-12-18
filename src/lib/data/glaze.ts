import "server-only";
import {
  FieldValue,
  type DocumentReference,
  type DocumentSnapshot,
  type Transaction,
} from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { HttpError } from "@/lib/data/feats";
import {
  GLAZE,
  claimAmount,
  dayKey,
  milestoneBonus,
  milestonesReached,
  nextStreak,
  splitSpend,
  type Settlement,
} from "@/lib/glaze/rules";
import { writeLedger } from "@/lib/glaze/ledger";

const LEDGER = "ledger";

export interface GlazeChange {
  /** Applied change to the earned balance, negative when a stake was lost */
  change: number;
  /** Earned plus bought, what the player sees */
  balance: number;
  earned: number;
  /** Always false. Kept until the screens stop reading it. */
  capped: boolean;
}

export interface Wallet {
  /** Stakeable, from play, the daily claim and the starting grant */
  earned: number;
  /** Spend-only, from purchases and premium. Never staked. */
  bought: number;
  total: number;
  /** The streak day the next claim counts as, or today's day once claimed */
  streak: number;
  canClaim: boolean;
  claimAmount: number;
}

const amountOf = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

/** Milestones the new earned balance has reached and that were not paid yet. Reads only, so call it before any write. */
async function dueMilestones(
  tx: Transaction,
  userRef: DocumentReference,
  earned: number,
): Promise<number[]> {
  const reached = milestonesReached(earned);
  if (reached.length === 0) return [];
  const entries = await Promise.all(
    reached.map((at) => tx.get(userRef.collection(LEDGER).doc(`milestone-${at}`))),
  );
  return reached.filter((_, i) => !entries[i]!.exists);
}

/** Pays each due milestone once. The ledger entry is named after the milestone, so a retry cannot pay twice. Returns the new earned balance. */
function payMilestones(
  tx: Transaction,
  userRef: DocumentReference,
  due: readonly number[],
  from: number,
): number {
  let balance = from;
  for (const at of due) {
    const bonus = milestoneBonus(at);
    balance += bonus;
    writeLedger(tx, userRef, {
      id: `milestone-${at}`,
      amount: bonus,
      reason: `milestone ${at}`,
      balanceAfter: balance,
      source: "milestone",
      earnedChange: bonus,
      boughtChange: 0,
    });
  }
  return balance;
}

function readWallet(user: DocumentSnapshot, today: string): Wallet {
  const earned = amountOf(user.get("glaze"), GLAZE.start);
  const bought = amountOf(user.get("bought"), 0);
  const claimed = user.get("glazeClaimDay");
  const streak = nextStreak(
    typeof claimed === "string" ? claimed : null,
    today,
    Number(user.get("glazeStreak")) || 0,
  );
  return {
    earned,
    bought,
    total: earned + bought,
    streak,
    canClaim: claimed !== today,
    claimAmount: claimAmount(streak),
  };
}

/** `opensAt` is set only while a new account's first daily claim is still locked */
export async function getWallet(uid: string): Promise<Wallet & { opensAt?: number }> {
  const snap = await adminDb().collection(COL.users).doc(uid).get();
  const wallet = readWallet(snap, dayKey(new Date()));
  const created = snap.get("createdAt") as { toMillis?: () => number } | undefined;
  const opens =
    typeof created?.toMillis === "function" ? created.toMillis() + GLAZE.claim.minAgeMs : 0;
  return opens > Date.now() ? { ...wallet, opensAt: opens } : wallet;
}

export async function getBalance(uid: string): Promise<number> {
  return (await getWallet(uid)).total;
}

/**
 * Applies a battle result to the earned balance in one transaction. The ledger entry is named
 * after `ref`, so repeating the same reference can never pay or charge twice. A stake larger
 * than the earned balance is refused, and the balance never goes below zero.
 */
export async function settleGlaze(
  uid: string,
  settlement: Settlement,
  stake: number,
  reason: string,
  ref: string,
): Promise<GlazeChange> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const entryRef = userRef.collection(LEDGER).doc(ref);

  return db.runTransaction(async (tx) => {
    const [user, entry] = await Promise.all([tx.get(userRef), tx.get(entryRef)]);
    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const bought = amountOf(user.get("bought"), 0);
    const unchanged: GlazeChange = {
      change: 0,
      balance: earned + bought,
      earned,
      capped: false,
    };

    if (entry.exists) return unchanged;
    if (stake > earned)
      throw new HttpError(409, "Not enough earned Glaze for that stake.");
    if (settlement.delta === 0) return unchanged;

    const next = Math.max(0, earned + settlement.delta);
    const due = settlement.delta > 0 ? await dueMilestones(tx, userRef, next) : [];
    const final = payMilestones(tx, userRef, due, next);
    tx.set(
      userRef,
      { glaze: final, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: ref,
      amount: next - earned,
      wanted: settlement.delta,
      stake,
      reason,
      balanceAfter: next,
      source: "play",
      ref,
      earnedChange: next - earned,
      boughtChange: 0,
    });

    return { change: next - earned, balance: final + bought, earned: final, capped: false };
  });
}

/** One claim per UTC day. The ledger entry is named after the day, so a retry cannot pay twice. */
export async function claimDaily(
  uid: string,
): Promise<{ amount: number; streak: number; balance: number; bonus: number }> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const today = dayKey(new Date());

  return db.runTransaction(async (tx) => {
    const user = await tx.get(userRef);
    if (typeof user.get("handle") !== "string")
      throw new HttpError(409, "Choose a handle first.");

    const created = user.get("createdAt") as { toMillis?: () => number } | undefined;
    const age =
      typeof created?.toMillis === "function"
        ? Date.now() - created.toMillis()
        : Number.POSITIVE_INFINITY;
    if (age < GLAZE.claim.minAgeMs)
      throw new HttpError(409, "Your first daily claim opens a day after you join.");

    const wallet = readWallet(user, today);
    if (!wallet.canClaim)
      throw new HttpError(409, "Already claimed today. Come back tomorrow.");

    const next = wallet.earned + wallet.claimAmount;
    const final = payMilestones(tx, userRef, await dueMilestones(tx, userRef, next), next);
    tx.set(
      userRef,
      {
        glaze: final,
        glazeClaimDay: today,
        glazeStreak: wallet.streak,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: `claim-${today}`,
      amount: wallet.claimAmount,
      reason: "daily claim",
      balanceAfter: next,
      source: "daily",
      earnedChange: wallet.claimAmount,
      boughtChange: 0,
    });

    return {
      amount: wallet.claimAmount,
      streak: wallet.streak,
      balance: final + wallet.bought,
      bonus: final - next,
    };
  });
}

/** Spends Glaze on something that is not a stake. Bought Glaze goes first, then earned. Idempotent by `ref`. */
export async function spendGlaze(
  uid: string,
  amount: number,
  reason: string,
  ref: string,
): Promise<{ balance: number }> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const entryRef = userRef.collection(LEDGER).doc(ref);

  return db.runTransaction(async (tx) => {
    const [user, entry] = await Promise.all([tx.get(userRef), tx.get(entryRef)]);
    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const bought = amountOf(user.get("bought"), 0);
    if (entry.exists) return { balance: earned + bought };

    const split = splitSpend(earned, bought, amount);
    if (!split) throw new HttpError(409, "Not enough Glaze.");

    const nextEarned = earned - split.earned;
    const nextBought = bought - split.bought;
    tx.set(
      userRef,
      { glaze: nextEarned, bought: nextBought, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: ref,
      amount: -amount,
      reason,
      balanceAfter: nextEarned + nextBought,
      source: "spend",
      ref,
      earnedChange: -split.earned,
      boughtChange: -split.bought,
    });

    return { balance: nextEarned + nextBought };
  });
}
