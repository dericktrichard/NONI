import "server-only";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

const FIRESTORE_NOT_FOUND = 5;

/** Stored on the user's own document, which the session check already reads, so showing pins costs no extra read */
export async function savePins(uid: string, rails: string[]): Promise<void> {
  try {
    await adminDb().collection(COL.users).doc(uid).update({ pinnedRails: rails });
  } catch (error) {
    if ((error as { code?: number }).code === FIRESTORE_NOT_FOUND) {
      throw new HttpError(409, "Set up your profile first.");
    }
    throw error;
  }
}
