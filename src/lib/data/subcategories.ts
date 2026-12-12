import "server-only";
import { SUBCATEGORY_MEDIA } from "@/config/media";
import { memoAsync } from "@/lib/cache/memo";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { groupSubcategories, type Subcategory } from "@/lib/explore/subcategories";
import type { MediaType } from "@/types/character";

const KEEP_MS = 10 * 60_000;
const LIMIT = 1000;

async function load(media: MediaType): Promise<Subcategory[]> {
  const snap = await adminDb()
    .collection(COL.characters)
    .where("media", "==", media)
    .select("verseId", "verseName", "draft")
    .limit(LIMIT)
    .get();
  return groupSubcategories(
    snap.docs
      .filter((doc) => doc.get("draft") !== true)
      .map((doc) => ({ verseId: doc.get("verseId"), verseName: doc.get("verseName") })),
  );
}

const loaders = new Map(
  SUBCATEGORY_MEDIA.map((media) => [media, memoAsync(KEEP_MS, () => load(media))] as const),
);

/** Kept for ten minutes, so the filter chips cost one read per character per ten minutes at most */
export async function fetchSubcategories(media: MediaType): Promise<Subcategory[]> {
  return (await loaders.get(media)?.()) ?? [];
}
