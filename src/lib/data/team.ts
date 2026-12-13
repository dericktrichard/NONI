import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { adminDb } from "@/lib/firebase/admin";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { COL } from "@/lib/firebase/paths";
import { peopleTerm } from "@/lib/people/term";
import { roleOf } from "@/lib/security/roles";
import { nextClaims, roleChangeIssue } from "@/lib/team/rules";
import type { TeamInput } from "@/lib/validation/team";

/** Accounts are read in pages of 1,000. More than this many accounts and the list says it stopped. */
const SCAN_PAGES = 5;

export interface StaffMember {
  uid: string;
  handle: string | null;
  email: string | null;
  role: "moderator" | "admin";
  /** Moderation log entries made by this person, all time */
  actions: number;
}

export async function listStaff(): Promise<{ staff: StaffMember[]; truncated: boolean }> {
  const auth = adminAuth();
  const found: { uid: string; email: string | null; role: "moderator" | "admin" }[] = [];

  let token: string | undefined;
  let truncated = false;
  for (let page = 0; page < SCAN_PAGES; page += 1) {
    const result = await auth.listUsers(1000, token);
    for (const user of result.users) {
      const role = roleOf(user.customClaims ?? {});
      if (role !== "user") found.push({ uid: user.uid, email: user.email ?? null, role });
    }
    token = result.pageToken;
    if (!token) break;
    if (page === SCAN_PAGES - 1) truncated = true;
  }

  const db = adminDb();
  const docs = found.length
    ? await db.getAll(...found.map((member) => db.collection(COL.users).doc(member.uid)))
    : [];

  // Keeps the public tag in step with the sign-in roles, for example after the role script
  await Promise.all(
    found.map((member, index) => {
      const doc = docs[index];
      return doc?.exists && doc.get("staff") !== member.role
        ? doc.ref.update({ staff: member.role }).catch(() => undefined)
        : undefined;
    }),
  );

  const staff = await Promise.all(
    found.map(async (member, index) => {
      const count = async (field: string) =>
        (await db.collection(COL.modLog).where(field, "==", member.uid).count().get()).data().count;
      const [byActor, byModerator] = await Promise.all([count("actorUid"), count("moderatorUid")]);
      const handle = docs[index]?.get("handle");
      return {
        ...member,
        handle: typeof handle === "string" ? handle : null,
        actions: byActor + byModerator,
      };
    }),
  );

  staff.sort((a, b) => Number(b.role === "admin") - Number(a.role === "admin") || b.actions - a.actions);
  return { staff, truncated };
}

async function resolveUid(input: TeamInput): Promise<string> {
  if (input.action === "remove") return input.uid;
  const term = peopleTerm(input.handle);
  const handle = term ? await adminDb().collection(COL.handles).doc(term).get() : null;
  const uid: unknown = handle?.get("uid");
  if (typeof uid !== "string") throw new HttpError(404, "No account has that handle.");
  return uid;
}

/** Makes a moderator or removes the role. The person is signed out and must sign in again. */
export async function changeModerator(actorUid: string, input: TeamInput): Promise<void> {
  const auth = adminAuth();
  const uid = await resolveUid(input);
  const user = await auth.getUser(uid).catch(() => null);
  if (!user) throw new HttpError(404, "Account not found.");

  const current = roleOf(user.customClaims ?? {});
  const on = input.action === "add";
  const issue = roleChangeIssue({
    actorUid,
    targetUid: uid,
    current,
    on,
    emailVerified: user.emailVerified,
  });
  if (issue) throw new HttpError(issue.startsWith("Admins") ? 403 : 400, issue);
  if (on === (current === "moderator")) return;

  await auth.setCustomUserClaims(uid, nextClaims(user.customClaims, on ? "moderator" : "user"));
  await auth.revokeRefreshTokens(uid);

  await adminDb()
    .collection(COL.users)
    .doc(uid)
    .update({ staff: on ? "moderator" : FieldValue.delete() })
    .catch((error) => console.error("staff tag failed", error));

  await adminDb()
    .collection(COL.modLog)
    .doc()
    .create({
      targetType: "staff",
      targetId: uid,
      action: on ? "moderator added" : "moderator removed",
      actorUid,
      at: FieldValue.serverTimestamp(),
    })
    .catch((error) => console.error("team log failed", error));
}
