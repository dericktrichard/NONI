import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { GLAZE } from "@/lib/glaze/rules";
import { bannerView } from "@/lib/plus/banner";
import { isActive } from "@/lib/plus/rules";
import { readLook, type Look } from "@/lib/profile/look";

export interface PlusState {
  plus: boolean;
  /** When Plus ends, null when it is not active */
  until: number | null;
  /** What the home hero shows right now: Plus active, the switch on and a profile banner set */
  banner: { url: string; position: string } | null;
  /** The switch itself. It keeps its setting while Plus is off. */
  bannerOn: boolean;
  /** A profile banner image exists, so the switch has something to show */
  hasBanner: boolean;
  /** Earned plus bought */
  balance: number;
}

const amountOf = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

function view(
  input: {
    plusUntil: unknown;
    homeBanner: unknown;
    bannerUntil: unknown;
    look: Look;
    balance: number;
  },
  now: number,
): PlusState {
  const until = isActive(input.plusUntil, now) ? input.plusUntil : null;
  const { on, showing } = bannerView(
    {
      plusUntil: input.plusUntil,
      homeBanner: input.homeBanner,
      bannerUntil: input.bannerUntil,
      bannerUrl: input.look.bannerUrl,
    },
    now,
  );
  return {
    plus: until !== null,
    until,
    banner:
      showing && input.look.bannerUrl
        ? { url: input.look.bannerUrl, position: input.look.bannerId ? "50% 15%" : "50% 50%" }
        : null,
    bannerOn: on,
    hasBanner: input.look.bannerUrl !== null,
    balance: input.balance,
  };
}

function readState(user: DocumentSnapshot, now: number): PlusState {
  return view(
    {
      plusUntil: user.get("plusUntil"),
      homeBanner: user.get("homeBanner"),
      bannerUntil: user.get("homeBannerUntil"),
      look: readLook(user.data() ?? {}),
      balance: amountOf(user.get("glaze"), GLAZE.start) + amountOf(user.get("bought"), 0),
    },
    now,
  );
}

export async function getPlus(uid: string): Promise<PlusState> {
  return readState(await adminDb().collection(COL.users).doc(uid).get(), Date.now());
}

/**
 * Turns the personal home banner on or off. Free for Plus members. Turning it on needs active Plus and
 * a profile banner image; turning it off is always allowed. One read and one write.
 */
export async function setHomeBanner(uid: string, on: boolean): Promise<PlusState> {
  const ref = adminDb().collection(COL.users).doc(uid);
  const user = await ref.get();
  if (!user.exists) throw new HttpError(404, "Profile not found.");

  const now = Date.now();
  const look = readLook(user.data() ?? {});
  if (on) {
    if (!isActive(user.get("plusUntil"), now))
      throw new HttpError(403, "NONI Plus is needed for the home banner.");
    if (!look.bannerUrl) throw new HttpError(409, "Set a profile banner image first.");
  }

  await ref.set({ homeBanner: on, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  return view(
    {
      plusUntil: user.get("plusUntil"),
      homeBanner: on,
      bannerUntil: user.get("homeBannerUntil"),
      look,
      balance: amountOf(user.get("glaze"), GLAZE.start) + amountOf(user.get("bought"), 0),
    },
    now,
  );
}

/** Whether Plus is active right now. One read, taken when a battle starts. */
export async function hasPlus(uid: string): Promise<boolean> {
  return isActive(
    (await adminDb().collection(COL.users).doc(uid).get()).get("plusUntil"),
    Date.now(),
  );
}
