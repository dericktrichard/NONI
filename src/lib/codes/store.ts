import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { COL } from "@/lib/firebase/paths";
import { planCodes, type CodeRecord, type CodeRow } from "./plan";

/** Where the next sequence number is kept. The settings collection is server-only. */
const COUNTER = "characterCodes";
/** Firestore allows 30 values in one "in" filter */
const IN_LIMIT = 30;
/** One call covers at most one import file */
export const ASSIGN_LIMIT = 200;

/**
 * Gives every row without a code its code, in one transaction.
 * Safe to repeat: rows that already have a code are left alone, and a code document can never be overwritten.
 * Takes the database as a parameter so scripts and the server use the same code.
 */
export async function assignCodes(
  db: Firestore,
  rows: readonly CodeRow[],
): Promise<CodeRecord[]> {
  if (rows.length === 0) return [];
  if (rows.length > ASSIGN_LIMIT) throw new RangeError("Too many rows for one call.");

  const groups = [...new Set(rows.map((row) => row.group))];
  const counterRef = db.collection(COL.settings).doc(COUNTER);

  return db.runTransaction(async (tx) => {
    const counter = await tx.get(counterRef);
    const existing: CodeRecord[] = [];
    for (let i = 0; i < groups.length; i += IN_LIMIT) {
      const snap = await tx.get(
        db.collection(COL.codes).where("group", "in", groups.slice(i, i + IN_LIMIT)),
      );
      for (const doc of snap.docs) {
        existing.push({
          code: doc.id,
          slug: String(doc.get("slug")),
          group: String(doc.get("group")),
          variant: Number(doc.get("variant")) || 0,
        });
      }
    }

    const plan = planCodes(existing, rows, Number(counter.get("next")) || 1);
    if (plan.skipped.length > 0) console.error("no code room for", plan.skipped);
    for (const record of plan.assignments) {
      tx.create(db.collection(COL.codes).doc(record.code), {
        slug: record.slug,
        group: record.group,
        variant: record.variant,
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    if (plan.assignments.length > 0) tx.set(counterRef, { next: plan.next });
    return plan.assignments;
  });
}
