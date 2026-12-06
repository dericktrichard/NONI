import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { syncMatchupImage } from "@/lib/data/admin-images";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { deleteCharacterImage } from "@/lib/storage/r2";
import type {
  ModerateCharacterImageInput,
  ReportCharacterImageInput,
} from "@/lib/validation/character-image";

const QUEUE_LIMIT = 200;
const SLUG_LIMIT = 30;

export interface ReportedCharacterImage {
  slug: string;
  name: string;
  imageUrl: string;
  credit: string | null;
  source: string | null;
  /** A copyright claim goes to the top of the queue */
  copyright: boolean;
  reports: { reason: string; note: string }[];
}

export async function reportCharacterImage(
  reporterUid: string,
  input: ReportCharacterImageInput,
): Promise<void> {
  const db = adminDb();
  const characterRef = db.collection(COL.characters).doc(input.slug);
  const reportRef = db.collection(COL.imageReports).doc(`${input.slug}_${reporterUid}`);

  await db.runTransaction(async (tx) => {
    const [character, existing] = await Promise.all([
      tx.get(characterRef),
      tx.get(reportRef),
    ]);
    const imageUrl = character.get("imageUrl");
    if (!character.exists || typeof imageUrl !== "string")
      throw new HttpError(404, "Image not found.");
    if (existing.exists && existing.get("imageUrl") === imageUrl)
      throw new HttpError(409, "You already reported this image.");

    tx.set(reportRef, {
      slug: input.slug,
      imageUrl,
      reporterUid,
      reason: input.reason,
      note: input.note,
      status: "open",
      createdAt: Timestamp.now(),
    });
  });
}

/** Removing clears the image everywhere it is copied, then deletes the stored file. Dismissing only closes the reports. */
export async function moderateCharacterImage(
  moderatorUid: string,
  input: ModerateCharacterImageInput,
): Promise<{ name: string }> {
  const db = adminDb();
  const ref = db.collection(COL.characters).doc(input.slug);
  const open = db
    .collection(COL.imageReports)
    .where("slug", "==", input.slug)
    .where("status", "==", "open")
    .limit(QUEUE_LIMIT);
  const removing = input.action === "remove";

  const { name, removed } = await db.runTransaction(async (tx) => {
    const [character, reports] = await Promise.all([tx.get(ref), tx.get(open)]);
    if (!character.exists) throw new HttpError(404, "Character not found.");

    const held = character.get("imageUrl");
    const url = typeof held === "string" ? held : null;
    if (removing && url === null) throw new HttpError(409, "That image is already gone.");

    const now = Timestamp.now();
    if (removing) {
      tx.update(ref, { imageUrl: null, imageCredit: null, imageSource: null, updatedAt: now });
    }
    for (const report of reports.docs) {
      tx.update(report.ref, {
        status: removing ? "actioned" : "dismissed",
        closedBy: moderatorUid,
        closedAt: now,
      });
    }
    tx.create(db.collection(COL.modLog).doc(), {
      moderatorUid,
      action: `character_image_${input.action}`,
      targetType: "character_image",
      targetId: input.slug,
      note: input.note,
      createdAt: now,
    });

    return {
      name: String(character.get("name") ?? input.slug),
      removed: removing ? url : null,
    };
  });

  if (removed) {
    await syncMatchupImage(input.slug, null).catch((error) =>
      console.error("matchup image clear failed", error),
    );
    await deleteCharacterImage(removed).catch((error) =>
      console.error("character image delete failed", error),
    );
  }
  return { name };
}

export async function getReportedCharacterImages(): Promise<ReportedCharacterImage[]> {
  const db = adminDb();
  const snap = await db
    .collection(COL.imageReports)
    .where("status", "==", "open")
    .limit(QUEUE_LIMIT)
    .get();
  if (snap.empty) return [];

  const slugs = [...new Set(snap.docs.map((doc) => String(doc.get("slug"))))].slice(
    0,
    SLUG_LIMIT,
  );
  const characters = new Map(
    (await db.getAll(...slugs.map((slug) => db.collection(COL.characters).doc(slug)))).map(
      (character) => [character.id, character] as const,
    ),
  );

  const stale = db.batch();
  let staleCount = 0;
  const groups = new Map<string, ReportedCharacterImage>();

  for (const doc of snap.docs) {
    const slug = String(doc.get("slug"));
    const character = characters.get(slug);
    if (!character) continue;

    const imageUrl = String(doc.get("imageUrl") ?? "");
    if (!character.exists || character.get("imageUrl") !== imageUrl) {
      stale.update(doc.ref, { status: "stale" });
      staleCount += 1;
      continue;
    }

    const reason = String(doc.get("reason") ?? "");
    const entry = { reason, note: String(doc.get("note") ?? "") };
    const group = groups.get(slug);
    if (group) {
      group.reports.push(entry);
      group.copyright ||= reason === "copyright";
    } else {
      const credit = character.get("imageCredit");
      const source = character.get("imageSource");
      groups.set(slug, {
        slug,
        name: String(character.get("name") ?? slug),
        imageUrl,
        credit: typeof credit === "string" ? credit : null,
        source: typeof source === "string" ? source : null,
        copyright: reason === "copyright",
        reports: [entry],
      });
    }
  }

  if (staleCount > 0) await stale.commit();
  return [...groups.values()].sort(
    (a, b) => Number(b.copyright) - Number(a.copyright) || b.reports.length - a.reports.length,
  );
}
