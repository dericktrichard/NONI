import "server-only";
import { Timestamp, type Firestore, type Transaction } from "firebase-admin/firestore";
import { PENDING_PER_USER, submitBlock } from "@/lib/characters/image-submissions";
import { syncMatchupImage } from "@/lib/data/admin-images";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { deleteCharacterImage } from "@/lib/storage/r2";
import type { ModerateSubmissionInput } from "@/lib/validation/image-submission";

const QUEUE_LIMIT = 100;

const millis = (value: unknown) => (value as Timestamp | undefined)?.toMillis() ?? 0;
const submissionId = (slug: string, uid: string) => `${slug}_${uid}`;

/** Reads what decides whether this person may suggest an image, and throws if they may not */
async function checkSubmit(db: Firestore, tx: Transaction, uid: string, slug: string) {
  const subRef = db.collection(COL.imageSubmissions).doc(submissionId(slug, uid));
  const [character, user, existing, mine] = await Promise.all([
    tx.get(db.collection(COL.characters).doc(slug)),
    tx.get(db.collection(COL.users).doc(uid)),
    tx.get(subRef),
    tx.get(
      db
        .collection(COL.imageSubmissions)
        .where("uid", "==", uid)
        .where("status", "==", "pending")
        .limit(PENDING_PER_USER + 1),
    ),
  ]);

  const block = submitBlock({
    characterExists: character.exists,
    hasImage: typeof character.get("imageUrl") === "string",
    profileExists: user.exists,
    blocked: user.get("uploadsBlocked") === true,
    pendingHere: existing.exists && existing.get("status") === "pending",
    pendingTotal: mine.size,
  });
  if (block) throw new HttpError(block.status, block.message);
  return subRef;
}

/** Checked before the file is stored, so a refused person costs no storage */
export async function assertCanSubmit(uid: string, slug: string): Promise<void> {
  const db = adminDb();
  await db.runTransaction((tx) => checkSubmit(db, tx, uid, slug).then(() => undefined));
}

export interface NewSubmission {
  uid: string;
  slug: string;
  url: string;
  credit: string;
  source: string;
}

export async function recordSubmission(input: NewSubmission): Promise<void> {
  const db = adminDb();
  await db.runTransaction(async (tx) => {
    const subRef = await checkSubmit(db, tx, input.uid, input.slug);
    tx.set(subRef, {
      slug: input.slug,
      uid: input.uid,
      url: input.url,
      credit: input.credit,
      source: input.source,
      status: "pending",
      createdAt: Timestamp.now(),
    });
  });
}

/** Approving puts the image on the character. Rejecting or blocking deletes the file. Others waiting on the same character are closed. */
export async function moderateSubmission(
  moderatorUid: string,
  input: ModerateSubmissionInput,
): Promise<void> {
  const db = adminDb();
  const subRef = db.collection(COL.imageSubmissions).doc(submissionId(input.slug, input.uid));
  const characterRef = db.collection(COL.characters).doc(input.slug);
  const waiting = db
    .collection(COL.imageSubmissions)
    .where("slug", "==", input.slug)
    .where("status", "==", "pending")
    .limit(50);
  const approving = input.action === "approve";

  const { approvedUrl, drop } = await db.runTransaction(async (tx) => {
    const [sub, character, pending] = await Promise.all([
      tx.get(subRef),
      tx.get(characterRef),
      tx.get(waiting),
    ]);
    if (!sub.exists || sub.get("status") !== "pending")
      throw new HttpError(404, "That suggestion is no longer open.");

    const url = String(sub.get("url"));
    const now = Timestamp.now();
    const others = pending.docs.filter((doc) => doc.id !== sub.id);
    // Two people can send the same file, which is stored once. A file is only deleted when nothing else uses it.
    const otherUrls = new Set(others.map((doc) => String(doc.get("url"))));
    let drop: string[];

    if (approving) {
      if (!character.exists) throw new HttpError(404, "Character not found.");
      if (typeof character.get("imageUrl") === "string")
        throw new HttpError(409, "That character already has an image. Reject this one.");
      tx.update(characterRef, {
        imageUrl: url,
        imageCredit: sub.get("credit"),
        imageSource: sub.get("source"),
        updatedAt: now,
      });
      for (const other of others) {
        tx.update(other.ref, { status: "superseded", closedBy: moderatorUid, closedAt: now });
      }
      drop = [...otherUrls].filter((held) => held !== url);
    } else {
      if (input.action === "block") {
        tx.update(db.collection(COL.users).doc(input.uid), { uploadsBlocked: true });
      }
      drop = otherUrls.has(url) ? [] : [url];
    }

    tx.update(subRef, {
      status: approving ? "approved" : "rejected",
      closedBy: moderatorUid,
      closedAt: now,
    });
    tx.create(db.collection(COL.modLog).doc(), {
      moderatorUid,
      action: `character_image_${input.action}`,
      targetType: "character_image",
      targetId: input.slug,
      ownerUid: input.uid,
      note: input.note,
      createdAt: now,
    });

    return { approvedUrl: approving ? url : null, drop };
  });

  if (approvedUrl) {
    await syncMatchupImage(input.slug, approvedUrl).catch((error) =>
      console.error("matchup image sync failed", error),
    );
  }
  for (const url of drop) {
    await deleteCharacterImage(url).catch((error) =>
      console.error("submission image delete failed", error),
    );
  }
}

export interface PendingSubmission {
  slug: string;
  name: string;
  uid: string;
  handle: string;
  imageUrl: string;
  credit: string;
  source: string;
  /** The character got an image some other way, so this one can only be rejected */
  taken: boolean;
}

export async function getPendingSubmissions(): Promise<PendingSubmission[]> {
  const db = adminDb();
  const snap = await db
    .collection(COL.imageSubmissions)
    .where("status", "==", "pending")
    .limit(QUEUE_LIMIT)
    .get();
  if (snap.empty) return [];

  const slugs = [...new Set(snap.docs.map((doc) => String(doc.get("slug"))))];
  const uids = [...new Set(snap.docs.map((doc) => String(doc.get("uid"))))];
  const [characters, users] = await Promise.all([
    db.getAll(...slugs.map((slug) => db.collection(COL.characters).doc(slug))),
    db.getAll(...uids.map((uid) => db.collection(COL.users).doc(uid))),
  ]);
  const characterById = new Map(characters.map((doc) => [doc.id, doc] as const));
  const userById = new Map(users.map((doc) => [doc.id, doc] as const));

  return snap.docs
    .sort((a, b) => millis(a.get("createdAt")) - millis(b.get("createdAt")))
    .flatMap((doc) => {
      const slug = String(doc.get("slug"));
      const uid = String(doc.get("uid"));
      const character = characterById.get(slug);
      if (!character?.exists) return [];
      return [
        {
          slug,
          name: String(character.get("name") ?? slug),
          uid,
          handle: String(userById.get(uid)?.get("handle") ?? ""),
          imageUrl: String(doc.get("url")),
          credit: String(doc.get("credit") ?? ""),
          source: String(doc.get("source") ?? ""),
          taken: typeof character.get("imageUrl") === "string",
        },
      ];
    });
}
