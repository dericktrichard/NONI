import "server-only";
import { FieldValue, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { CUSTOM_ID } from "@/lib/flair/rules";
import type {
  ModerateTitleInput,
  ReportTitleInput,
} from "@/lib/validation/title-moderation";

const REPORTS = "titleReports";
const QUEUE_LIMIT = 200;
const USER_LIMIT = 30;

export interface ReportedTitle {
  uid: string;
  handle: string;
  title: string;
  /** The account can no longer set custom titles */
  blocked: boolean;
  reports: { reason: string; note: string }[];
}

/** The custom title a player is wearing right now, which is the only one anyone else can see */
function worn(user: DocumentSnapshot): string | null {
  const text = user.get("customTitle");
  return user.get("flairTitle") === CUSTOM_ID && typeof text === "string" && text !== ""
    ? text
    : null;
}

export async function reportTitle(reporterUid: string, input: ReportTitleInput): Promise<void> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(input.uid);
  const reportRef = db.collection(REPORTS).doc(`${input.uid}_${reporterUid}`);

  await db.runTransaction(async (tx) => {
    const [user, existing] = await Promise.all([tx.get(userRef), tx.get(reportRef)]);
    const title = user.exists ? worn(user) : null;
    if (title === null) throw new HttpError(404, "Title not found.");
    if (input.uid === reporterUid) throw new HttpError(403, "You cannot report your own title.");
    if (existing.exists && existing.get("title") === title)
      throw new HttpError(409, "You already reported this title.");

    tx.set(reportRef, {
      targetUid: input.uid,
      title,
      reporterUid,
      reason: input.reason,
      note: input.note,
      status: "open",
      createdAt: Timestamp.now(),
    });
  });
}

/** Removing clears the title. Blocking also stops the account from setting another. Dismissing only closes the reports. */
export async function moderateTitle(
  moderatorUid: string,
  input: ModerateTitleInput,
): Promise<{ handle: string }> {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(input.uid);
  const open = db
    .collection(REPORTS)
    .where("targetUid", "==", input.uid)
    .where("status", "==", "open")
    .limit(QUEUE_LIMIT);
  const removing = input.action !== "dismiss";

  return db.runTransaction(async (tx) => {
    const [user, reports] = await Promise.all([tx.get(userRef), tx.get(open)]);
    if (!user.exists) throw new HttpError(404, "User not found.");
    if (removing && worn(user) === null) throw new HttpError(409, "That title is already gone.");

    const now = Timestamp.now();
    if (removing) {
      tx.update(userRef, {
        customTitle: FieldValue.delete(),
        customTitleAt: FieldValue.delete(),
        flairTitle: FieldValue.delete(),
        ...(input.action === "block" ? { customTitleBlocked: true } : {}),
      });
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
      action: `title_${input.action}`,
      targetType: "profile_title",
      targetId: input.uid,
      ownerUid: input.uid,
      note: input.note,
      createdAt: now,
    });

    return { handle: String(user.get("handle") ?? "") };
  });
}

export async function getReportedTitles(): Promise<ReportedTitle[]> {
  const db = adminDb();
  const snap = await db
    .collection(REPORTS)
    .where("status", "==", "open")
    .limit(QUEUE_LIMIT)
    .get();
  if (snap.empty) return [];

  const uids = [...new Set(snap.docs.map((doc) => String(doc.get("targetUid"))))].slice(
    0,
    USER_LIMIT,
  );
  const users = new Map(
    (await db.getAll(...uids.map((id) => db.collection(COL.users).doc(id)))).map(
      (user) => [user.id, user] as const,
    ),
  );

  const stale = db.batch();
  let staleCount = 0;
  const groups = new Map<string, ReportedTitle>();

  for (const doc of snap.docs) {
    const uid = String(doc.get("targetUid"));
    const user = users.get(uid);
    if (!user) continue;

    const title = String(doc.get("title") ?? "");
    if (!user.exists || worn(user) !== title) {
      stale.update(doc.ref, { status: "stale" });
      staleCount += 1;
      continue;
    }

    const entry = {
      reason: String(doc.get("reason") ?? ""),
      note: String(doc.get("note") ?? ""),
    };
    const group = groups.get(uid);
    if (group) group.reports.push(entry);
    else {
      groups.set(uid, {
        uid,
        handle: String(user.get("handle") ?? ""),
        title,
        blocked: user.get("customTitleBlocked") === true,
        reports: [entry],
      });
    }
  }

  if (staleCount > 0) await stale.commit();
  return [...groups.values()].sort((a, b) => b.reports.length - a.reports.length);
}
