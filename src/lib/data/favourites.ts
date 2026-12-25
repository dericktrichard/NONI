import "server-only";
import { Timestamp, type Query, type QueryDocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { favouriteLimit, favouriteLimitText } from "@/lib/favourites/limit";
import { FAVOURITE_PAGE } from "@/lib/favourites/page";
import { isActive } from "@/lib/plus/rules";
import { isPublished } from "@/lib/import/published";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

export const FAVOURITES = "favourites";
const PROFILE_SHOWN = 12;

export interface FavouriteCard {
  id: string;
  name: string;
  verse: string;
  imageUrl: string | null;
}

export interface FavouriteState {
  favourited: boolean;
  fans: number;
}

const image = (value: unknown): string | null =>
  typeof value === "string" && value.startsWith("https://") ? value : null;

export async function readFavourite(
  uid: string,
  characterId: string,
): Promise<FavouriteState> {
  const db = adminDb();
  const [fav, character] = await Promise.all([
    db.collection(COL.users).doc(uid).collection(FAVOURITES).doc(characterId).get(),
    db.collection(COL.characters).doc(characterId).get(),
  ]);
  if (!character.exists || !isPublished(character.data()))
    throw new HttpError(404, "Character not found.");
  return { favourited: fav.exists, fans: Number(character.get("fanCount")) || 0 };
}

export async function setFavourite(
  uid: string,
  characterId: string,
  on: boolean,
): Promise<FavouriteState> {
  const db = adminDb();
  const characterRef = db.collection(COL.characters).doc(characterId);
  const userRef = db.collection(COL.users).doc(uid);
  const favRef = userRef.collection(FAVOURITES).doc(characterId);

  return db.runTransaction(async (tx) => {
    const [character, user, fav] = await Promise.all([
      tx.get(characterRef),
      tx.get(userRef),
      tx.get(favRef),
    ]);
    if (!character.exists || !isPublished(character.data()))
      throw new HttpError(404, "Character not found.");

    const fans = Number(character.get("fanCount")) || 0;
    const count = Number(user.get("favouriteCount")) || 0;
    const plus = isActive(user.get("plusUntil"), Date.now());
    if (on === fav.exists) return { favourited: on, fans };

    if (on) {
      if (count >= favouriteLimit(plus)) {
        throw new HttpError(409, favouriteLimitText(plus, "characters"));
      }
      tx.create(favRef, {
        characterId,
        name: String(character.get("name") ?? characterId),
        verse: String(character.get("verseName") ?? ""),
        imageUrl: image(character.get("imageUrl")),
        createdAt: Timestamp.now(),
      });
      tx.update(characterRef, { fanCount: fans + 1 });
      tx.set(userRef, { favouriteCount: count + 1 }, { merge: true });
      return { favourited: true, fans: fans + 1 };
    }

    tx.delete(favRef);
    tx.update(characterRef, { fanCount: Math.max(0, fans - 1) });
    tx.set(userRef, { favouriteCount: Math.max(0, count - 1) }, { merge: true });
    return { favourited: false, fans: Math.max(0, fans - 1) };
  });
}

const toCard = (doc: QueryDocumentSnapshot): FavouriteCard => ({
  id: doc.id,
  name: String(doc.get("name") ?? doc.id),
  verse: String(doc.get("verse") ?? ""),
  imageUrl: image(doc.get("imageUrl")),
});

/** Who owns a handle, and whether the profile is hidden. Null when the handle is not in use. */
export async function favouriteOwner(
  handle: string,
): Promise<{ uid: string; hidden: boolean } | null> {
  const db = adminDb();
  const owner = await db.collection(COL.handles).doc(handle).get();
  if (!owner.exists) return null;
  const uid = String(owner.get("uid"));
  const user = await db.collection(COL.users).doc(uid).get();
  if (!user.exists || user.get("handle") !== handle) return null;
  return { uid, hidden: user.get("private") === true };
}

/** The next page of favourites, newest first. `after` is the id of the last card already shown. */
export async function listFavouritesAfter(
  uid: string,
  after: string | null,
): Promise<{ items: FavouriteCard[]; next: string | null }> {
  const col = adminDb().collection(COL.users).doc(uid).collection(FAVOURITES);
  let query: Query = col.orderBy("createdAt", "desc");
  if (after !== null) {
    const cursor = await col.doc(after).get();
    if (!cursor.exists) return { items: [], next: null };
    query = query.startAfter(cursor);
  }
  const snap = await query.limit(FAVOURITE_PAGE + 1).get();
  const items = snap.docs.slice(0, FAVOURITE_PAGE).map(toCard);
  return { items, next: snap.docs.length > FAVOURITE_PAGE ? items[items.length - 1]!.id : null };
}

export async function listFavourites(uid: string): Promise<FavouriteCard[]> {
  const snap = await adminDb()
    .collection(COL.users)
    .doc(uid)
    .collection(FAVOURITES)
    .orderBy("createdAt", "desc")
    .limit(PROFILE_SHOWN)
    .get();

  return snap.docs.map(toCard);
}
