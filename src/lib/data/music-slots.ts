import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { writeLedger } from "@/lib/glaze/ledger";
import { GLAZE } from "@/lib/glaze/rules";
import { MUSIC_SLOTS, cleanExtra, nextSlot, slotTotal } from "@/lib/music/slots";
import { isActive } from "@/lib/plus/rules";

export interface MusicSlots {
  uid: string;
  plus: boolean;
  slots: number;
  max: number;
  price: number;
  nextSlot: number | null;
  bought: number;
}

const amountOf = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

function read(uid: string, user: DocumentSnapshot): MusicSlots {
  const extra = user.get("musicSlots");
  return {
    uid,
    plus: isActive(user.get("plusUntil"), Date.now()),
    slots: slotTotal(extra),
    max: MUSIC_SLOTS.max,
    price: MUSIC_SLOTS.price,
    nextSlot: nextSlot(extra),
    bought: amountOf(user.get("bought"), 0),
  };
}

export async function getMusicSlots(uid: string): Promise<MusicSlots> {
  return read(uid, await adminDb().collection(COL.users).doc(uid).get());
}

export async function buyMusicSlot(uid: string, slot: number): Promise<MusicSlots> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const entryRef = userRef.collection("ledger").doc(`music-slot-${slot}`);

  return db.runTransaction(async (tx) => {
    const [user, entry] = await Promise.all([tx.get(userRef), tx.get(entryRef)]);
    const state = read(uid, user);
    if (!state.plus) throw new HttpError(403, "NONI Plus is needed for music.");
    if (entry.exists || slot <= state.slots) return state;
    if (slot !== state.slots + 1) throw new HttpError(409, "Unlock slots in order.");
    if (state.bought < MUSIC_SLOTS.price)
      throw new HttpError(409, "Extra slots are paid with bought Glaze.");

    const extra = cleanExtra(user.get("musicSlots")) + 1;
    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const bought = state.bought - MUSIC_SLOTS.price;
    tx.set(
      userRef,
      { bought, musicSlots: extra, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: entryRef.id,
      amount: -MUSIC_SLOTS.price,
      reason: `music slot ${slot}`,
      balanceAfter: earned + bought,
      source: "music",
      ref: `slot-${slot}`,
      earnedChange: 0,
      boughtChange: -MUSIC_SLOTS.price,
    });

    return { ...state, slots: slotTotal(extra), nextSlot: nextSlot(extra), bought };
  });
}
