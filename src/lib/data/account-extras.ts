import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

const TITLE_REPORTS = "titleReports";
const BATCH = 400;

async function removeMatching(collection: string, field: string, uid: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection(collection).where(field, "==", uid).get();
  for (let i = 0; i < snap.docs.length; i += BATCH) {
    const batch = db.batch();
    for (const doc of snap.docs.slice(i, i + BATCH)) batch.delete(doc.ref);
    await batch.commit();
  }
  return snap.size;
}

export const removeDevices = (uid: string): Promise<number> =>
  removeMatching(COL.pushSubs, "uid", uid);

export async function removeTitleReports(uid: string): Promise<number> {
  const [made, about] = await Promise.all([
    removeMatching(TITLE_REPORTS, "reporterUid", uid),
    removeMatching(TITLE_REPORTS, "targetUid", uid),
  ]);
  return made + about;
}
