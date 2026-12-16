import "server-only";
import { FieldValue, Timestamp, type Firestore } from "firebase-admin/firestore";
import { planIdolRanks, type RankRow } from "@/lib/belief/rank";
import {
  IDOL_SUMMARY_FIELDS,
  readReach,
  toIdolSummary,
  toIdolView,
  type IdolAdminRow,
  type IdolSummary,
  type IdolView,
} from "@/lib/belief/view";
import { adminDb } from "@/lib/firebase/admin";
import { COL, SLUG_RE } from "@/lib/firebase/paths";

const BOARD_LIMIT = 300;
const ADMIN_LIMIT = 1000;
const CHUNK = 400;

/** Published idols in rank order. Drafts have no rank, so the query never returns them. */
export async function fetchIdolBoard(limit = BOARD_LIMIT): Promise<IdolSummary[]> {
  try {
    const snap = await adminDb()
      .collection(COL.idols)
      .orderBy("beliefRank", "asc")
      .select(...IDOL_SUMMARY_FIELDS, "draft")
      .limit(Math.min(limit, BOARD_LIMIT))
      .get();
    return snap.docs.flatMap((doc) => toIdolSummary(doc.id, doc.data()) ?? []);
  } catch (error) {
    console.error("idol board failed", error);
    return [];
  }
}

/** The idols ranked after `after`, one page. Reads only what it returns plus one to know if more follow. */
export async function fetchIdolPage(
  after: number,
  limit: number,
): Promise<{ items: IdolSummary[]; next: number | null }> {
  const snap = await adminDb()
    .collection(COL.idols)
    .orderBy("beliefRank", "asc")
    .startAfter(after)
    .select(...IDOL_SUMMARY_FIELDS, "draft")
    .limit(limit + 1)
    .get();
  const items = snap.docs.flatMap((doc) => toIdolSummary(doc.id, doc.data()) ?? []);
  const shown = items.slice(0, limit);
  const last = shown[shown.length - 1];
  return { items: shown, next: items.length > limit && last ? last.rank : null };
}

export async function fetchIdol(slug: string): Promise<IdolView | null> {
  if (slug.length > 80 || !SLUG_RE.test(slug)) return null;
  const doc = await adminDb().collection(COL.idols).doc(slug).get();
  return doc.exists ? toIdolView(doc.id, doc.data() ?? {}) : null;
}

/** Every idol, drafts too, for the admin table */
export async function listIdolsAdmin(): Promise<IdolAdminRow[]> {
  const snap = await adminDb()
    .collection(COL.idols)
    .select("name", "categoryName", "tier", "score", "audience", "beliefRank", "draft", "reach")
    .limit(ADMIN_LIMIT)
    .get();

  return snap.docs
    .map((doc) => {
      const dates = readReach(doc.get("reach")).map((item) => item.asOf).sort();
      return {
        slug: doc.id,
        name: String(doc.get("name") ?? doc.id),
        categoryName: String(doc.get("categoryName") ?? ""),
        tier: String(doc.get("tier") ?? ""),
        score: Number(doc.get("score")) || 0,
        audience: Number(doc.get("audience")) || 0,
        rank: typeof doc.get("beliefRank") === "number" ? (doc.get("beliefRank") as number) : null,
        draft: doc.get("draft") === true,
        oldestAsOf: dates[0] ?? "",
      };
    })
    .sort((a, b) => Number(a.draft) - Number(b.draft) || (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.name.localeCompare(b.name));
}

/** Puts every published idol in order by belief. Safe to repeat. */
export async function rerankIdols(db: Firestore = adminDb()): Promise<{ total: number; changed: number }> {
  const snap = await db.collection(COL.idols).limit(ADMIN_LIMIT).get();
  const rows: RankRow[] = snap.docs
    .filter((doc) => doc.get("draft") !== true)
    .map((doc) => ({
      slug: doc.id,
      name: String(doc.get("name") ?? doc.id),
      reach: readReach(doc.get("reach")),
      favourites: Number(doc.get("favourites")) || 0,
      doubts: Number(doc.get("doubts")) || 0,
      rank: typeof doc.get("beliefRank") === "number" ? (doc.get("beliefRank") as number) : null,
      score: typeof doc.get("score") === "number" ? (doc.get("score") as number) : null,
    }));

  const updates = planIdolRanks(rows);
  const now = Timestamp.now();
  for (let i = 0; i < updates.length; i += CHUNK) {
    const batch = db.batch();
    for (const { slug, fields } of updates.slice(i, i + CHUNK)) {
      batch.update(db.collection(COL.idols).doc(slug), { ...fields, updatedAt: now });
    }
    await batch.commit();
  }
  return { total: rows.length, changed: updates.length };
}

/** Moves every draft onto the board, then ranks the field once */
export async function publishIdolDrafts(actorUid: string): Promise<number> {
  const db = adminDb();
  const drafts = await db
    .collection(COL.idols)
    .where("draft", "==", true)
    .select("name")
    .limit(ADMIN_LIMIT)
    .get();
  if (drafts.empty) return 0;

  const now = Timestamp.now();
  for (let i = 0; i < drafts.docs.length; i += CHUNK) {
    const batch = db.batch();
    for (const doc of drafts.docs.slice(i, i + CHUNK)) {
      batch.update(doc.ref, { draft: FieldValue.delete(), updatedAt: now });
    }
    await batch.commit();
  }

  await db.collection(COL.modLog).doc().create({
    targetType: "idol",
    action: "publish",
    actorUid,
    count: drafts.size,
    slugs: drafts.docs.slice(0, 200).map((doc) => doc.id),
    at: FieldValue.serverTimestamp(),
  });

  await rerankIdols(db);
  return drafts.size;
}
