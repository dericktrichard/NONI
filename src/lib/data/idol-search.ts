import "server-only";
import { memoAsync } from "@/lib/cache/memo";
import { matchIdols, type IdolHit, type SearchableIdol } from "@/lib/belief/search";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";

const KEEP_MS = 5 * 60_000;
const LIMIT = 300;

const link = (value: unknown): string | null =>
  typeof value === "string" && value.startsWith("https://") ? value : null;

/** One read per ranked idol, shared by every search for five minutes */
const load = memoAsync(KEEP_MS, async (): Promise<SearchableIdol[]> => {
  const snap = await adminDb()
    .collection(COL.idols)
    .orderBy("beliefRank", "asc")
    .select("name", "aliases", "categoryName", "tier", "tierIndex", "imageUrl")
    .limit(LIMIT)
    .get();
  return snap.docs.map((doc, index) => {
    const aliases: unknown = doc.get("aliases");
    return {
      id: doc.id,
      name: String(doc.get("name") ?? doc.id),
      aliases: Array.isArray(aliases) ? aliases.map(String) : [],
      categoryName: String(doc.get("categoryName") ?? ""),
      tier: String(doc.get("tier") ?? ""),
      tierIndex: Number(doc.get("tierIndex")) || 0,
      imageUrl: link(doc.get("imageUrl")),
      rank: index,
    };
  });
});

export async function searchIdols(term: string): Promise<IdolHit[]> {
  return matchIdols(await load(), term);
}
