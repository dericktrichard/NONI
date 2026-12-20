import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import { COL } from "@/lib/firebase/paths";
import type { SheetIdol, SheetIdolReach } from "@/lib/xlsx/idol-sheet";

/** Far above the idol roster. One read per idol, only on the admin's own export. */
const LIMIT = 2000;
const FIELDS = [
  "name",
  "aliases",
  "categoryName",
  "bornYear",
  "summary",
  "reach",
  "audience",
  "score",
  "tier",
  "favourites",
  "draft",
  "imageUrl",
  "imageCredit",
] as const;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const num = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

function reachOf(value: unknown): SheetIdolReach[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const { platform, count, asOf } = (item ?? {}) as Record<string, unknown>;
    return typeof platform === "string" && typeof count === "number" && typeof asOf === "string"
      ? [{ platform, count, asOf }]
      : [];
  });
}

/** Every idol, best score first. Idols hold no admin-only data, so nothing else is read. */
export async function loadSheetIdols(db: Firestore): Promise<SheetIdol[]> {
  const snap = await db.collection(COL.idols).select(...FIELDS).limit(LIMIT).get();
  const aliases = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

  return snap.docs
    .map((doc): SheetIdol => ({
      slug: doc.id,
      name: text(doc.get("name")),
      category: text(doc.get("categoryName")),
      bornYear: num(doc.get("bornYear")),
      aliases: aliases(doc.get("aliases")),
      summary: text(doc.get("summary")),
      reach: reachOf(doc.get("reach")),
      audience: num(doc.get("audience")),
      score: num(doc.get("score")),
      tier: text(doc.get("tier")),
      favourites: num(doc.get("favourites")) ?? 0,
      status: doc.get("draft") === true ? "draft" : "published",
      imageCredit: text(doc.get("imageCredit")),
      hasImage: text(doc.get("imageUrl")) !== "",
    }))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.slug.localeCompare(b.slug));
}
