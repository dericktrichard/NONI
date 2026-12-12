import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { buildIdolDoc } from "@/lib/belief/doc";
import { parseIdolImport } from "@/lib/belief/import";
import { idolSlug, planIdolImport, type IdolPlan } from "@/lib/belief/plan";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL, SLUG_RE } from "@/lib/firebase/paths";

const FIRESTORE_ALREADY_EXISTS = 6;

async function existingSlugs(slugs: string[]): Promise<Set<string>> {
  const unique = [...new Set(slugs)];
  if (unique.length === 0) return new Set();
  const db = adminDb();
  const docs = await db.getAll(...unique.map((slug) => db.collection(COL.idols).doc(slug)), {
    fieldMask: ["name"],
  });
  return new Set(docs.filter((doc) => doc.exists).map((doc) => doc.id));
}

/** Checks a file against the rules, itself and the database. Writes nothing. */
export async function reviewIdolImport(text: string): Promise<IdolPlan> {
  const parsed = parseIdolImport(text);
  if (!parsed.ok) throw new HttpError(400, parsed.error);

  const slugs = parsed.rows
    .map(idolSlug)
    .filter((slug) => slug.length > 0 && slug.length <= 80 && SLUG_RE.test(slug));
  return planIdolImport(parsed.rows, await existingSlugs(slugs), new Date());
}

/** Creates every valid new row as an unpublished draft, in one batch with one log entry */
export async function commitIdolImport(actorUid: string, text: string) {
  const { items, ready } = await reviewIdolImport(text);
  if (ready.length === 0) return { created: 0, items };

  const db = adminDb();
  const now = Timestamp.now();
  const batch = db.batch();
  for (const row of ready) {
    batch.create(db.collection(COL.idols).doc(row.slug), {
      ...buildIdolDoc(row),
      draft: true,
      createdAt: now,
      updatedAt: now,
    });
  }
  batch.create(db.collection(COL.modLog).doc(), {
    targetType: "idol",
    action: "import",
    actorUid,
    count: ready.length,
    slugs: ready.map((row) => row.slug),
    at: FieldValue.serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    if ((error as { code?: number }).code === FIRESTORE_ALREADY_EXISTS) {
      throw new HttpError(409, "Some idols were added since the preview. Preview again.");
    }
    throw error;
  }
  return { created: ready.length, items };
}
