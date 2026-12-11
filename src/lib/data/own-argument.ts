import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL, matchupId } from "@/lib/firebase/paths";
import { ownArgumentIssue } from "@/lib/matchup/own-argument";

const MAX_OPEN_REPORTS = 100;

/** An argument's id is its author's uid, so the caller can only ever reach their own. */
function refOf(uid: string, a: string, b: string) {
  return adminDb()
    .collection(COL.matchups)
    .doc(matchupId(a, b))
    .collection(COL.arguments)
    .doc(uid);
}

export async function editArgument(
  uid: string,
  input: { a: string; b: string; body: string },
): Promise<void> {
  const ref = refOf(uid, input.a, input.b);
  await adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpError(404, "You have no argument in this matchup.");
    const issue = ownArgumentIssue(snap.get("status"));
    if (issue) throw new HttpError(409, issue);
    if (snap.get("body") === input.body) return;
    tx.update(ref, { body: input.body, editedAt: FieldValue.serverTimestamp() });
  });
}

export async function deleteArgument(
  uid: string,
  input: { a: string; b: string },
): Promise<void> {
  const db = adminDb();
  const id = matchupId(input.a, input.b);
  const ref = refOf(uid, input.a, input.b);
  const matchupRef = db.collection(COL.matchups).doc(id);

  await db.runTransaction(async (tx) => {
    const [snap, open] = await Promise.all([
      tx.get(ref),
      tx.get(
        db
          .collection(COL.reports)
          .where("matchupId", "==", id)
          .where("argumentId", "==", uid)
          .where("status", "==", "open")
          .limit(MAX_OPEN_REPORTS),
      ),
    ]);
    if (!snap.exists) throw new HttpError(404, "You have no argument in this matchup.");
    const issue = ownArgumentIssue(snap.get("status"));
    if (issue) throw new HttpError(409, issue);

    for (const report of open.docs) {
      tx.update(report.ref, {
        status: "dismissed",
        resolvedBy: "author",
        resolvedAt: FieldValue.serverTimestamp(),
      });
    }
    tx.update(matchupRef, { argumentCount: FieldValue.increment(-1) });
    tx.delete(ref);
  });

  /* The votes on it go too, so nothing is left behind */
  await db.recursiveDelete(ref).catch((error) => console.error("argument votes cleanup failed", error));
}
