import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import type { FavouriteState } from "@/lib/data/favourites";
import { favouriteLimit, favouriteLimitText } from "@/lib/favourites/limit";
import { isActive } from "@/lib/plus/rules";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

/** Under each account, next to its character favourites. Server-only like the rest of the idols. */
export const IDOL_FAVOURITES = "idolFavourites";

/** Only a ranked idol can be favourited: drafts have no rank */
const isLive = (data: FirebaseFirestore.DocumentData | undefined): boolean =>
  data !== undefined && data.draft !== true && typeof data.beliefRank === "number";

export async function readIdolFavourite(uid: string, slug: string): Promise<FavouriteState> {
  const db = adminDb();
  const [fav, idol] = await Promise.all([
    db.collection(COL.users).doc(uid).collection(IDOL_FAVOURITES).doc(slug).get(),
    db.collection(COL.idols).doc(slug).get(),
  ]);
  if (!idol.exists || !isLive(idol.data())) throw new HttpError(404, "Idol not found.");
  return { favourited: fav.exists, fans: Number(idol.get("favourites")) || 0 };
}

/** Counts toward the same favourites limit as characters (50, or 100 with Plus). The idol's count feeds the capped bonus at the next recount. */
export async function setIdolFavourite(
  uid: string,
  slug: string,
  on: boolean,
): Promise<FavouriteState> {
  const db = adminDb();
  const idolRef = db.collection(COL.idols).doc(slug);
  const userRef = db.collection(COL.users).doc(uid);
  const favRef = userRef.collection(IDOL_FAVOURITES).doc(slug);

  return db.runTransaction(async (tx) => {
    const [idol, user, fav] = await Promise.all([tx.get(idolRef), tx.get(userRef), tx.get(favRef)]);
    if (!idol.exists || !isLive(idol.data())) throw new HttpError(404, "Idol not found.");

    const fans = Number(idol.get("favourites")) || 0;
    const count = Number(user.get("favouriteCount")) || 0;
    const plus = isActive(user.get("plusUntil"), Date.now());
    if (on === fav.exists) return { favourited: on, fans };

    if (on) {
      if (count >= favouriteLimit(plus)) {
        throw new HttpError(409, favouriteLimitText(plus, "characters or idols"));
      }
      tx.create(favRef, {
        slug,
        name: String(idol.get("name") ?? slug),
        createdAt: Timestamp.now(),
      });
      tx.update(idolRef, { favourites: fans + 1 });
      tx.set(userRef, { favouriteCount: count + 1 }, { merge: true });
      return { favourited: true, fans: fans + 1 };
    }

    tx.delete(favRef);
    tx.update(idolRef, { favourites: Math.max(0, fans - 1) });
    tx.set(userRef, { favouriteCount: Math.max(0, count - 1) }, { merge: true });
    return { favourited: false, fans: Math.max(0, fans - 1) };
  });
}
