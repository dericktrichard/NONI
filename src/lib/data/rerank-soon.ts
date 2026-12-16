import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import { rerankAll } from "@/lib/data/rerank";
import { COL } from "@/lib/firebase/paths";

/**
 * A full recount reads every character, so one burst of verified feats must not trigger one each.
 * The first request after the gap runs it, and anything in between is marked pending for the next run.
 */
export const RERANK_GAP_MS = 30 * 60_000;
const DOC = "rerank";

async function claim(db: Firestore, now: number, onlyIfPending: boolean): Promise<boolean> {
  const ref = db.collection(COL.settings).doc(DOC);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const last = Number(snap.get("lastAt")) || 0;
    if (onlyIfPending && snap.get("pending") !== true) return false;
    if (now - last < RERANK_GAP_MS) {
      tx.set(ref, { pending: true }, { merge: true });
      return false;
    }
    tx.set(ref, { lastAt: now, pending: false }, { merge: true });
    return true;
  });
}

/** Recounts now unless one ran in the last half hour. Returns whether it ran. */
export async function rerankSoon(db: Firestore): Promise<boolean> {
  if (!(await claim(db, Date.now(), false))) return false;
  await rerankAll(db);
  return true;
}

/** Called by the daily job, so a recount skipped by the gap is never lost */
export async function rerankIfPending(db: Firestore): Promise<boolean> {
  if (!(await claim(db, Date.now(), true))) return false;
  await rerankAll(db);
  return true;
}
