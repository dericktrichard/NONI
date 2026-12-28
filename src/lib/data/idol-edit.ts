import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { rerankIdols } from "@/lib/data/idols";
import { getR2Env } from "@/lib/env.r2";
import { adminDb } from "@/lib/firebase/admin";
import { COL, SLUG_RE } from "@/lib/firebase/paths";
import { buildSearchKeys } from "@/lib/search-keys";
import { slugify } from "@/lib/slug";
import { isStoredAt } from "@/lib/storage/hosts";
import { deleteIdolImage } from "@/lib/storage/r2";
import type { IdolEditData } from "@/types/admin-idol";
import type { IdolEditInput } from "@/lib/validation/idol-edit";

const str = (value: unknown): string | null => (typeof value === "string" ? value : null);

export async function getIdolForEdit(slug: string): Promise<IdolEditData | null> {
  if (slug.length > 80 || !SLUG_RE.test(slug)) return null;
  const doc = await adminDb().collection(COL.idols).doc(slug).get();
  if (!doc.exists) return null;
  const aliases: unknown = doc.get("aliases");
  return {
    slug,
    name: String(doc.get("name") ?? slug),
    category: String(doc.get("categoryName") ?? ""),
    aliases: Array.isArray(aliases) ? aliases.map(String) : [],
    summary: String(doc.get("summary") ?? ""),
    draft: doc.get("draft") === true,
    imageUrl: str(doc.get("imageUrl")),
    imageCredit: str(doc.get("imageCredit")),
    imageSource: str(doc.get("imageSource")),
  };
}

async function log(slug: string, action: string, actorUid: string): Promise<void> {
  await adminDb()
    .collection(COL.modLog)
    .doc()
    .create({
      targetType: "idol",
      targetId: slug,
      action,
      actorUid,
      at: FieldValue.serverTimestamp(),
    })
    .catch((error) => console.error("idol log failed", error));
}

/** Changes the details people read. The address stays the same. Removing the photo also deletes its file. */
export async function updateIdol(input: IdolEditInput, actorUid: string): Promise<void> {
  const categoryId = slugify(input.category);
  if (!categoryId) throw new HttpError(400, "Use letters or numbers in the category.");

  const ref = adminDb().collection(COL.idols).doc(input.slug);
  const doc = await ref.get();
  if (!doc.exists) throw new HttpError(404, "Idol not found.");
  const previous = str(doc.get("imageUrl"));

  await ref.update({
    name: input.name,
    aliases: input.aliases,
    searchKeys: buildSearchKeys([input.name, ...input.aliases, input.category]),
    categoryId,
    categoryName: input.category,
    summary: input.summary,
    ...(input.removeImage
      ? { imageUrl: null, imageCredit: null, imageSource: null }
      : {}),
    updatedAt: Timestamp.now(),
  });

  if (input.removeImage && previous) {
    await deleteIdolImage(previous).catch((error) => console.error("idol image delete failed", error));
  }
  await log(input.slug, input.removeImage ? "edit, photo removed" : "edit", actorUid);
}

export interface SavedIdolImage {
  slug: string;
  url: string;
  credit: string;
  source: string;
  actorUid: string;
}

/** Removes the idol, its photo and its place in the ranking. Other idols move up at once. */
export async function deleteIdol(slug: string, actorUid: string): Promise<void> {
  const ref = adminDb().collection(COL.idols).doc(slug);
  const doc = await ref.get();
  if (!doc.exists) throw new HttpError(404, "Idol not found.");
  const image = str(doc.get("imageUrl"));

  await ref.delete();
  if (image) {
    await deleteIdolImage(image).catch((error) => console.error("idol image delete failed", error));
  }
  await log(slug, "delete", actorUid);
  await rerankIdols().catch((error) => console.error("idol rerank failed", error));
}

/** Points the idol at its new photo, then deletes the old file so nothing is left behind */
export async function saveIdolImage(saved: SavedIdolImage): Promise<void> {
  if (!isStoredAt(saved.url, getR2Env().bases, "idols")) {
    throw new HttpError(400, "Upload the image through the form.");
  }
  const ref = adminDb().collection(COL.idols).doc(saved.slug);
  const doc = await ref.get();
  if (!doc.exists) throw new HttpError(404, "Idol not found.");
  const previous = str(doc.get("imageUrl"));

  await ref.update({
    imageUrl: saved.url,
    imageCredit: saved.credit,
    imageSource: saved.source,
    updatedAt: Timestamp.now(),
  });

  if (previous && previous !== saved.url) {
    await deleteIdolImage(previous).catch((error) => console.error("idol image delete failed", error));
  }
  await log(saved.slug, "photo", saved.actorUid);
}
