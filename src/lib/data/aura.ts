import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { AURA, applyVote, auraScore } from "@/lib/aura/rules";
import { memoAsync } from "@/lib/cache/memo";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { isPublished } from "@/lib/import/published";
import { PAGE, type Page } from "@/lib/paging/rules";
import { rankRows } from "@/lib/standing/rules";

/** One small document per person and character, under the person's account. Server-only. */
export const AURA_VOTES = "aura";
const MAX_ROWS = 60;
const KEEP_MS = 60_000;

export interface AuraSummary {
  score: number | null;
  votes: number;
}

export interface AuraState extends AuraSummary {
  mine: number | null;
}

export interface AuraRow {
  rank: number;
  slug: string;
  name: string;
  imageUrl: string | null;
  value: number;
  votes: number;
}

const own = (value: unknown): number | null =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= AURA.max
    ? value
    : null;

const summaryOf = (character: { get(field: string): unknown }): AuraSummary => ({
  score: typeof character.get("auraScore") === "number" ? (character.get("auraScore") as number) : null,
  votes: Number(character.get("auraCount")) || 0,
});

export async function getAuraSummary(slug: string): Promise<AuraSummary> {
  try {
    const character = await adminDb().collection(COL.characters).doc(slug).get();
    return character.exists ? summaryOf(character) : { score: null, votes: 0 };
  } catch (error) {
    console.error("aura summary failed", error);
    return { score: null, votes: 0 };
  }
}

export async function readAura(uid: string, slug: string): Promise<AuraState> {
  const db = adminDb();
  const [character, vote] = await Promise.all([
    db.collection(COL.characters).doc(slug).get(),
    db.collection(COL.users).doc(uid).collection(AURA_VOTES).doc(slug).get(),
  ]);
  if (!character.exists || !isPublished(character.data()))
    throw new HttpError(404, "Character not found.");
  return { ...summaryOf(character), mine: own(vote.get("value")) };
}

export async function setAura(uid: string, slug: string, value: number): Promise<AuraState> {
  const db = adminDb();
  const characterRef = db.collection(COL.characters).doc(slug);
  const voteRef = db.collection(COL.users).doc(uid).collection(AURA_VOTES).doc(slug);

  return db.runTransaction(async (tx) => {
    const [character, vote] = await Promise.all([tx.get(characterRef), tx.get(voteRef)]);
    if (!character.exists || !isPublished(character.data()))
      throw new HttpError(404, "Character not found.");

    const previous = own(vote.get("value"));
    if (previous === value) return { ...summaryOf(character), mine: value };

    const tally = applyVote(previous, value, {
      sum: Number(character.get("auraSum")) || 0,
      count: Number(character.get("auraCount")) || 0,
    });
    const score = auraScore(tally);

    tx.update(characterRef, {
      auraSum: tally.sum,
      auraCount: tally.count,
      auraScore: score ?? FieldValue.delete(),
    });
    tx.set(voteRef, { characterId: slug, value, updatedAt: Timestamp.now() });
    return { score, votes: tally.count, mine: value };
  });
}

async function loadAura(): Promise<AuraRow[]> {
  const snap = await adminDb()
    .collection(COL.characters)
    .orderBy("auraScore", "desc")
    .limit(MAX_ROWS)
    .get();

  const rows = snap.docs.flatMap((doc) => {
    if (!isPublished(doc.data())) return [];
    const image = doc.get("imageUrl");
    return [
      {
        slug: doc.id,
        name: String(doc.get("name") ?? doc.id),
        imageUrl: typeof image === "string" ? image : null,
        value: Number(doc.get("auraScore")) || 0,
        votes: Number(doc.get("auraCount")) || 0,
      },
    ];
  });

  return rankRows(
    rows,
    (row) => row.value,
    (row) => row.slug,
  );
}

const cached = memoAsync(KEEP_MS, loadAura);

/** One page of the Aura list. It is built once a minute and sliced here. */
export async function getAuraPage(offset = 0, limit = PAGE): Promise<Page<AuraRow, number>> {
  try {
    const all = await cached();
    const end = offset + limit;
    return { items: all.slice(offset, end), next: end < all.length ? end : null };
  } catch (error) {
    console.error("aura page failed", error);
    return { items: [], next: null };
  }
}
