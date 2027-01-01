import "server-only";
import type { DocumentData, Query } from "firebase-admin/firestore";
import { EXPORT_CAP, plain } from "@/lib/account/export";
import { adminDb } from "@/lib/firebase/admin";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { COL } from "@/lib/firebase/paths";

type Section = { items: unknown[]; truncated: boolean } | { error: true };

/** One section never stops the others. A failed one is marked, not silently left out. */
async function section(
  query: Query,
  pick?: (data: DocumentData) => object,
): Promise<Section> {
  try {
    const snap = await query.limit(EXPORT_CAP + 1).get();
    return {
      items: snap.docs.slice(0, EXPORT_CAP).map((doc) => ({
        id: doc.id,
        path: doc.ref.path,
        ...(plain(pick ? pick(doc.data()) : doc.data()) as object),
      })),
      truncated: snap.size > EXPORT_CAP,
    };
  } catch (error) {
    console.error("export section failed", error);
    return { error: true };
  }
}

const hostOf = (value: unknown): string | null => {
  try {
    return new URL(String(value)).hostname;
  } catch {
    return null;
  }
};

const SHAPES: Record<string, (data: DocumentData) => object> = {
  pushDevices: (data) => ({ service: hostOf(data.endpoint), createdAt: data.createdAt }),
};

/** Everything NONI holds that is tied to this account, as one JSON-ready object */
export async function exportAccount(uid: string) {
  const db = adminDb();
  const userRef = db.collection(COL.users).doc(uid);
  const queries: Record<string, Query> = {
    glazeLedger: userRef.collection("ledger").orderBy("createdAt", "desc"),
    favourites: userRef.collection("favourites"),
    idolFavourites: userRef.collection("idolFavourites"),
    idolDoubts: userRef.collection("idolDoubts"),
    auraVotes: userRef.collection("aura"),
    notices: userRef.collection("notices"),
    daily: userRef.collection("daily"),
    lists: db.collection(COL.lists).where("ownerUid", "==", uid),
    fans: db.collection("fans").where("uid", "==", uid),
    imageSuggestions: db.collection(COL.imageSubmissions).where("uid", "==", uid),
    imageReports: db.collection(COL.imageReports).where("reporterUid", "==", uid),
    feats: db
      .collectionGroup(COL.feats)
      .where("authorId", "==", uid)
      .orderBy("createdAt", "desc"),
    arguments: db.collectionGroup(COL.arguments).where("authorId", "==", uid),
    votes: db.collectionGroup(COL.votes).where("uid", "==", uid),
    orders: db.collection(COL.orders).where("uid", "==", uid),
    pushDevices: db.collection(COL.pushSubs).where("uid", "==", uid),
    titleReports: db.collection("titleReports").where("reporterUid", "==", uid),
  };

  const [user, signIn, ...found] = await Promise.all([
    userRef.get(),
    adminAuth()
      .getUser(uid)
      .then((record) => ({
        email: record.email ?? null,
        emailVerified: record.emailVerified,
        joined: record.metadata.creationTime,
        providers: record.providerData.map((provider) => provider.providerId),
      }))
      .catch(() => null),
    ...Object.entries(queries).map(([key, query]) => section(query, SHAPES[key])),
  ]);

  return {
    format: "noni-export-1",
    generatedAt: new Date().toISOString(),
    uid,
    note: `Each list holds at most ${EXPORT_CAP} items. A section marked "error" could not be read, so ask again later.`,
    signIn,
    account: plain(user.data() ?? {}),
    ...Object.fromEntries(Object.keys(queries).map((key, i) => [key, found[i]])),
  };
}
