import "server-only";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { PIN_LIMIT, pinLimit } from "@/lib/home/pins";
import { PLUS_PERKS, isActive } from "@/lib/plus/rules";

/** Stored on the user's own document, which the session check already reads, so showing pins costs no extra read */
export async function savePins(uid: string, rails: string[]): Promise<void> {
  const ref = adminDb().collection(COL.users).doc(uid);
  const user = await ref.get();
  if (!user.exists) throw new HttpError(409, "Set up your profile first.");

  const plus = isActive(user.get("plusUntil"), Date.now());
  if (rails.length > pinLimit(plus)) {
    throw new HttpError(
      403,
      `You can pin ${PIN_LIMIT} rails. NONI Plus raises it to ${PLUS_PERKS.pins}.`,
    );
  }
  await ref.update({ pinnedRails: rails });
}
