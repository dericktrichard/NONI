import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { bankSlugFromReason, chunk } from "@/lib/account/cleanup";
import { auraScore, removeVote } from "@/lib/aura/rules";
import { AURA_VOTES } from "@/lib/data/aura";
import { CONTRIBUTORS, LEDGER } from "@/lib/data/banks";
import { FAVOURITES } from "@/lib/data/favourites";
import { IDOL_DOUBTS } from "@/lib/data/idol-doubts";
import { IDOL_FAVOURITES } from "@/lib/data/idol-favourites";
import { FANS } from "@/lib/data/standing";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

const BATCH = 400;
const FAVOURITE_CHUNK = 25;
const LEDGER_PAGE = 500;
const LEDGER_PAGES = 20;

export interface PlayCleanup {
  favourites: number;
  fanRows: number;
  bankRows: number;
  /** Doubts and aura votes taken back from idols and characters */
  reactions?: number;
}

/** Each favourite counted one fan for its character. Give those back. */
async function releaseFavourites(uid: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection(COL.users).doc(uid).collection(FAVOURITES).get();
  for (const part of chunk(snap.docs, FAVOURITE_CHUNK)) {
    await db.runTransaction(async (tx) => {
      const characters = await Promise.all(
        part.map((doc) => tx.get(db.collection(COL.characters).doc(doc.id))),
      );
      for (const character of characters) {
        if (!character.exists) continue;
        const fans = Number(character.get("fanCount")) || 0;
        tx.update(character.ref, { fanCount: Math.max(0, fans - 1) });
      }
    });
  }
  return snap.size;
}

/** Same for idols: each favourite counted one believer toward the capped bonus */
async function releaseIdolFavourites(uid: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection(COL.users).doc(uid).collection(IDOL_FAVOURITES).get();
  for (const part of chunk(snap.docs, FAVOURITE_CHUNK)) {
    await db.runTransaction(async (tx) => {
      const idols = await Promise.all(
        part.map((doc) => tx.get(db.collection(COL.idols).doc(doc.id))),
      );
      for (const idol of idols) {
        if (!idol.exists) continue;
        const fans = Number(idol.get("favourites")) || 0;
        tx.update(idol.ref, { favourites: Math.max(0, fans - 1) });
      }
    });
  }
  return snap.size;
}

/** Each doubt counted once against an idol. Give those back. */
async function releaseIdolDoubts(uid: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection(COL.users).doc(uid).collection(IDOL_DOUBTS).get();
  for (const part of chunk(snap.docs, FAVOURITE_CHUNK)) {
    await db.runTransaction(async (tx) => {
      const idols = await Promise.all(
        part.map((doc) => tx.get(db.collection(COL.idols).doc(doc.id))),
      );
      for (const idol of idols) {
        if (!idol.exists) continue;
        const doubts = Number(idol.get("doubts")) || 0;
        tx.update(idol.ref, { doubts: Math.max(0, doubts - 1) });
      }
    });
  }
  return snap.size;
}

/** Takes each aura vote back out of its character's totals */
async function releaseAura(uid: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection(COL.users).doc(uid).collection(AURA_VOTES).get();
  for (const part of chunk(snap.docs, FAVOURITE_CHUNK)) {
    await db.runTransaction(async (tx) => {
      const characters = await Promise.all(
        part.map((doc) => tx.get(db.collection(COL.characters).doc(doc.id))),
      );
      characters.forEach((character, index) => {
        const value = part[index]?.get("value");
        if (!character.exists || typeof value !== "number") return;
        const tally = removeVote(value, {
          sum: Number(character.get("auraSum")) || 0,
          count: Number(character.get("auraCount")) || 0,
        });
        tx.update(character.ref, {
          auraSum: tally.sum,
          auraCount: tally.count,
          auraScore: auraScore(tally) ?? FieldValue.delete(),
        });
      });
    });
  }
  return snap.size;
}

async function removeFanRows(uid: string): Promise<number> {
  const db = adminDb();
  const snap = await db.collection(FANS).where("uid", "==", uid).get();
  for (const part of chunk(snap.docs, BATCH)) {
    const batch = db.batch();
    for (const doc of part) batch.delete(doc.ref);
    await batch.commit();
  }
  return snap.size;
}

/** The Glaze paid into a bank stays there (spending is final). Only the contributor row, which names the account, goes. */
async function removeBankRows(uid: string): Promise<number> {
  const db = adminDb();
  const ledger = db.collection(COL.users).doc(uid).collection(LEDGER);
  const slugs = new Set<string>();

  let last: DocumentSnapshot | undefined;
  for (let page = 0; page < LEDGER_PAGES; page += 1) {
    let query = ledger
      .orderBy("reason")
      .startAt("bank ")
      .endAt("bank \uf8ff")
      .limit(LEDGER_PAGE);
    if (last) query = query.startAfter(last);
    const snap = await query.get();
    for (const doc of snap.docs) {
      const slug = bankSlugFromReason(doc.get("reason"));
      if (slug) slugs.add(slug);
    }
    if (snap.size < LEDGER_PAGE) break;
    last = snap.docs[snap.size - 1];
  }

  for (const part of chunk([...slugs], BATCH)) {
    const batch = db.batch();
    for (const slug of part) {
      batch.delete(db.collection(COL.banks).doc(slug).collection(CONTRIBUTORS).doc(uid));
    }
    await batch.commit();
  }
  return slugs.size;
}

/** Runs before the account document goes, because it reads the account's own favourites and ledger. A failed step is logged and the rest still run. */
export async function cleanUpPlay(uid: string): Promise<PlayCleanup> {
  const step = (name: string, run: () => Promise<number>) =>
    run().catch((error) => {
      console.error(`account cleanup ${name} failed`, error);
      return 0;
    });
  return {
    favourites:
      (await step("favourites", () => releaseFavourites(uid))) +
      (await step("idol favourites", () => releaseIdolFavourites(uid))),
    fanRows: await step("fans", () => removeFanRows(uid)),
    bankRows: await step("banks", () => removeBankRows(uid)),
    reactions:
      (await step("idol doubts", () => releaseIdolDoubts(uid))) +
      (await step("aura", () => releaseAura(uid))),
  };
}
