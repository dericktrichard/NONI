import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { isAccent, type AccentId } from "@/lib/plus/accent";
import { isActive } from "@/lib/plus/rules";

export interface PlusStyle {
  /** NONI Plus is active right now */
  plus: boolean;
  accent: AccentId | null;
  /** The small Plus mark beside the handle is shown. On unless the player turned it off. */
  mark: boolean;
}

const refOf = (uid: string) => adminDb().collection(COL.users).doc(uid);

function read(user: DocumentSnapshot): PlusStyle {
  const accent: unknown = user.get("accent");
  return {
    plus: isActive(user.get("plusUntil"), Date.now()),
    accent: isAccent(accent) ? accent : null,
    mark: user.get("plusMark") !== false,
  };
}

export async function getPlusStyle(uid: string): Promise<PlusStyle> {
  return read(await refOf(uid).get());
}

export async function setAccent(uid: string, accent: AccentId | null): Promise<PlusStyle> {
  const ref = refOf(uid);
  const before = read(await ref.get());
  if (accent !== null && !before.plus)
    throw new HttpError(403, "Accent colours come with NONI Plus.");
  await ref.set({ accent: accent ?? FieldValue.delete() }, { merge: true });
  return { ...before, accent };
}

export async function setMark(uid: string, on: boolean): Promise<PlusStyle> {
  const ref = refOf(uid);
  const before = read(await ref.get());
  await ref.set({ plusMark: on ? FieldValue.delete() : false }, { merge: true });
  return { ...before, mark: on };
}
