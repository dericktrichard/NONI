import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import {
  CUSTOM_ID,
  CUSTOM_TITLE,
  checkTitleText,
  findFlair,
  isFrame,
  isTitle,
  titleWaitDays,
  type FlairKind,
} from "@/lib/flair/rules";
import { GLAZE, splitSpend } from "@/lib/glaze/rules";
import { writeLedger } from "@/lib/glaze/ledger";

const LEDGER = "ledger";

export interface FlairState {
  owned: string[];
  frame: string | null;
  title: string | null;
  /** The player's own title text, kept even while it is not worn */
  custom: string | null;
  customOn: boolean;
  /** Whole days until the custom text may be changed, 0 when it can be changed now */
  customWaitDays: number;
  /** Earned plus bought */
  balance: number;
}

const amountOf = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

function read(user: DocumentSnapshot): FlairState {
  const stored: unknown = user.get("flairOwned");
  const frame: unknown = user.get("frame");
  const title: unknown = user.get("flairTitle");
  const custom: unknown = user.get("customTitle");
  return {
    owned: Array.isArray(stored)
      ? stored.filter((value): value is string => typeof value === "string")
      : [],
    frame: isFrame(frame) ? frame : null,
    title: isTitle(title) ? title : null,
    custom: typeof custom === "string" && custom !== "" ? custom : null,
    customOn: title === CUSTOM_ID,
    customWaitDays: titleWaitDays(user.get("customTitleAt"), Date.now()),
    balance: amountOf(user.get("glaze"), GLAZE.start) + amountOf(user.get("bought"), 0),
  };
}

export async function getFlair(uid: string): Promise<FlairState> {
  return read(await adminDb().collection(COL.users).doc(uid).get());
}

/**
 * Buys one item in a single transaction. Bought Glaze is spent first. The ledger entry is named after the item,
 * so a retry or double click can never charge twice, and an owned item is never charged again.
 */
export async function buyFlair(uid: string, id: string): Promise<FlairState> {
  const found = findFlair(id);
  if (!found) throw new HttpError(400, "Unknown item.");

  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const entryRef = userRef.collection(LEDGER).doc(`flair-${id}`);

  return db.runTransaction(async (tx) => {
    const [user, entry] = await Promise.all([tx.get(userRef), tx.get(entryRef)]);
    if (typeof user.get("handle") !== "string")
      throw new HttpError(409, "Choose a handle first.");

    const state = read(user);
    if (entry.exists || state.owned.includes(id)) return state;

    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const bought = amountOf(user.get("bought"), 0);
    const split = splitSpend(earned, bought, found.price);
    if (!split) throw new HttpError(409, "Not enough Glaze.");

    const nextEarned = earned - split.earned;
    const nextBought = bought - split.bought;
    tx.set(
      userRef,
      {
        glaze: nextEarned,
        bought: nextBought,
        flairOwned: FieldValue.arrayUnion(id),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: entryRef.id,
      amount: -found.price,
      reason: `flair ${id}`,
      balanceAfter: nextEarned + nextBought,
      source: "flair",
      ref: id,
      earnedChange: -split.earned,
      boughtChange: -split.bought,
    });

    return { ...state, owned: [...state.owned, id], balance: nextEarned + nextBought };
  });
}

/** Puts an owned item on the profile. It replaces the frame or title already worn. */
export async function equipFlair(uid: string, id: string): Promise<FlairState> {
  if (id === CUSTOM_ID) return equipCustom(uid);
  const found = findFlair(id);
  if (!found) throw new HttpError(400, "Unknown item.");

  const userRef = adminDb().collection(COL.users).doc(uid);
  const state = read(await userRef.get());
  if (!state.owned.includes(id)) throw new HttpError(409, "You do not own that yet.");

  await userRef.set(found.kind === "frame" ? { frame: id } : { flairTitle: id }, {
    merge: true,
  });
  return found.kind === "frame"
    ? { ...state, frame: id }
    : { ...state, title: id, customOn: false };
}

async function equipCustom(uid: string): Promise<FlairState> {
  const userRef = adminDb().collection(COL.users).doc(uid);
  const state = read(await userRef.get());
  if (!state.owned.includes(CUSTOM_ID) || state.custom === null)
    throw new HttpError(409, "You do not own that yet.");

  await userRef.set({ flairTitle: CUSTOM_ID }, { merge: true });
  return { ...state, title: null, customOn: true };
}

/**
 * Buys the custom title on the first call, and changes its text on later ones. The purchase is one transaction
 * with a ledger line named after the item, so a retry never charges twice. Changing the text starts a short wait.
 */
export async function setCustomTitle(uid: string, raw: string): Promise<FlairState> {
  const checked = checkTitleText(raw);
  if (!checked.ok) throw new HttpError(400, checked.error);
  const text = checked.text;

  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const entryRef = userRef.collection(LEDGER).doc(`flair-${CUSTOM_ID}`);

  return db.runTransaction(async (tx) => {
    const [user, entry] = await Promise.all([tx.get(userRef), tx.get(entryRef)]);
    if (typeof user.get("handle") !== "string")
      throw new HttpError(409, "Choose a handle first.");

    if (user.get("customTitleBlocked") === true)
      throw new HttpError(403, "Custom titles are turned off for your account.");

    const state = read(user);
    const owned = state.owned.includes(CUSTOM_ID);

    if (entry.exists || owned) {
      const changed = text !== state.custom;
      if (changed && state.customWaitDays > 0)
        throw new HttpError(
          409,
          `You can change your title again in ${state.customWaitDays} ${state.customWaitDays === 1 ? "day" : "days"}.`,
        );
      tx.set(
        userRef,
        {
          customTitle: text,
          ...(changed ? { customTitleAt: Date.now() } : {}),
          flairTitle: CUSTOM_ID,
          flairOwned: FieldValue.arrayUnion(CUSTOM_ID),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      return {
        ...state,
        owned: owned ? state.owned : [...state.owned, CUSTOM_ID],
        title: null,
        custom: text,
        customOn: true,
        customWaitDays: changed ? CUSTOM_TITLE.cooldownDays : state.customWaitDays,
      };
    }

    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const bought = amountOf(user.get("bought"), 0);
    const split = splitSpend(earned, bought, CUSTOM_TITLE.price);
    if (!split) throw new HttpError(409, "Not enough Glaze.");

    const nextEarned = earned - split.earned;
    const nextBought = bought - split.bought;
    tx.set(
      userRef,
      {
        glaze: nextEarned,
        bought: nextBought,
        flairOwned: FieldValue.arrayUnion(CUSTOM_ID),
        customTitle: text,
        flairTitle: CUSTOM_ID,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: entryRef.id,
      amount: -CUSTOM_TITLE.price,
      reason: "flair custom title",
      balanceAfter: nextEarned + nextBought,
      source: "flair",
      ref: CUSTOM_ID,
      earnedChange: -split.earned,
      boughtChange: -split.bought,
    });

    return {
      ...state,
      owned: [...state.owned, CUSTOM_ID],
      title: null,
      custom: text,
      customOn: true,
      customWaitDays: 0,
      balance: nextEarned + nextBought,
    };
  });
}

export async function clearFlair(uid: string, kind: FlairKind): Promise<FlairState> {
  const userRef = adminDb().collection(COL.users).doc(uid);
  await userRef.set(
    { [kind === "frame" ? "frame" : "flairTitle"]: FieldValue.delete() },
    { merge: true },
  );
  return read(await userRef.get());
}
