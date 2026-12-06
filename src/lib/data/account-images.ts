import "server-only";
import { fileIsFree } from "@/lib/characters/image-submissions";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { deleteCharacterImage } from "@/lib/storage/r2";

const BATCH = 400;

/**
 * Removes this person's image suggestions and image reports. A stored file is deleted only when
 * their pending suggestion was its last user. Safe to repeat, so a failed deletion can be retried.
 */
export async function removeImageItems(uid: string): Promise<number> {
  const db = adminDb();
  const [submissions, reports] = await Promise.all([
    db.collection(COL.imageSubmissions).where("uid", "==", uid).get(),
    db.collection(COL.imageReports).where("reporterUid", "==", uid).get(),
  ]);

  const drop = new Set<string>();
  for (const doc of submissions.docs.filter((item) => item.get("status") === "pending")) {
    const url = String(doc.get("url"));
    const [others, character] = await Promise.all([
      db
        .collection(COL.imageSubmissions)
        .where("url", "==", url)
        .where("status", "==", "pending")
        .limit(2)
        .get(),
      db.collection(COL.characters).doc(String(doc.get("slug"))).get(),
    ]);
    const free = fileIsFree({
      url,
      characterUrl: character.get("imageUrl"),
      heldByOthers: others.docs.some((other) => other.get("uid") !== uid),
    });
    if (free) drop.add(url);
  }

  const refs = [...submissions.docs, ...reports.docs].map((doc) => doc.ref);
  for (let i = 0; i < refs.length; i += BATCH) {
    const batch = db.batch();
    for (const ref of refs.slice(i, i + BATCH)) batch.delete(ref);
    await batch.commit();
  }

  for (const url of drop) {
    await deleteCharacterImage(url).catch((error) =>
      console.error("suggestion image delete failed", error),
    );
  }
  return refs.length;
}
