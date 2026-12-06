import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

export type ImageTarget =
  | { status: "unknown" }
  | { status: "skipped"; slug: string }
  | { status: "ready"; slug: string };

/** Finds the character behind an admin code. Skips one that has an image unless replacing. */
export async function findImageTarget(code: string, replace: boolean): Promise<ImageTarget> {
  const db = adminDb();
  const slug = (await db.collection(COL.codes).doc(code).get()).get("slug");
  if (typeof slug !== "string") return { status: "unknown" };

  const character = await db.collection(COL.characters).doc(slug).get();
  if (!character.exists) return { status: "unknown" };
  if (!replace && typeof character.get("imageUrl") === "string") {
    return { status: "skipped", slug };
  }
  return { status: "ready", slug };
}

/** Points the matchup cards that copy a character's image at a new one, or clears it */
export async function syncMatchupImage(slug: string, url: string | null): Promise<void> {
  const db = adminDb();
  const matchups = await db
    .collection(COL.matchups)
    .where("characterIds", "array-contains", slug)
    .limit(400)
    .get();
  if (matchups.empty) return;

  const batch = db.batch();
  for (const doc of matchups.docs) {
    batch.update(
      doc.ref,
      doc.get("characterAId") === slug ? { aImageUrl: url } : { bImageUrl: url },
    );
  }
  await batch.commit();
}

export interface SavedImage {
  slug: string;
  code: string;
  url: string;
  credit: string;
  source: string;
  actorUid: string;
}

/** Points the character, and the matchup cards that copy its image, at the new image, and logs who did it */
export async function saveCharacterImage(saved: SavedImage): Promise<void> {
  const db = adminDb();
  await db.collection(COL.characters).doc(saved.slug).update({
    imageUrl: saved.url,
    imageCredit: saved.credit,
    imageSource: saved.source,
    updatedAt: Timestamp.now(),
  });

  await syncMatchupImage(saved.slug, saved.url);

  await db
    .collection(COL.modLog)
    .doc()
    .create({
      targetType: "character",
      targetId: saved.slug,
      action: "image",
      actorUid: saved.actorUid,
      code: saved.code,
      source: saved.source,
      at: FieldValue.serverTimestamp(),
    })
    .catch((error) => console.error("image log failed", error));
}
