import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

/** Under each account, next to its idol favourites. Server-only like the rest of the idols. */
export const IDOL_DOUBTS = "idolDoubts";

export interface DoubtState {
  doubted: boolean;
  doubts: number;
}

/** Only a ranked idol can be doubted: drafts have no rank */
const isLive = (data: FirebaseFirestore.DocumentData | undefined): boolean =>
  data !== undefined && data.draft !== true && typeof data.beliefRank === "number";

export async function getDoubtCount(slug: string): Promise<number> {
  try {
    const idol = await adminDb().collection(COL.idols).doc(slug).get();
    return Number(idol.get("doubts")) || 0;
  } catch (error) {
    console.error("doubt count failed", error);
    return 0;
  }
}

export async function readIdolDoubt(uid: string, slug: string): Promise<DoubtState> {
  const db = adminDb();
  const [doubt, idol] = await Promise.all([
    db.collection(COL.users).doc(uid).collection(IDOL_DOUBTS).doc(slug).get(),
    db.collection(COL.idols).doc(slug).get(),
  ]);
  if (!idol.exists || !isLive(idol.data())) throw new HttpError(404, "Idol not found.");
  return { doubted: doubt.exists, doubts: Number(idol.get("doubts")) || 0 };
}

/** The count feeds belief at the next daily recount, like favourites do */
export async function setIdolDoubt(uid: string, slug: string, on: boolean): Promise<DoubtState> {
  const db = adminDb();
  const idolRef = db.collection(COL.idols).doc(slug);
  const doubtRef = db.collection(COL.users).doc(uid).collection(IDOL_DOUBTS).doc(slug);

  return db.runTransaction(async (tx) => {
    const [idol, doubt] = await Promise.all([tx.get(idolRef), tx.get(doubtRef)]);
    if (!idol.exists || !isLive(idol.data())) throw new HttpError(404, "Idol not found.");

    const doubts = Number(idol.get("doubts")) || 0;
    if (on === doubt.exists) return { doubted: on, doubts };

    if (on) {
      tx.create(doubtRef, { slug, createdAt: Timestamp.now() });
      tx.update(idolRef, { doubts: doubts + 1 });
      return { doubted: true, doubts: doubts + 1 };
    }
    tx.delete(doubtRef);
    tx.update(idolRef, { doubts: Math.max(0, doubts - 1) });
    return { doubted: false, doubts: Math.max(0, doubts - 1) };
  });
}
