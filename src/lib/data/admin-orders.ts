import "server-only";
import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { reverseOrder } from "@/lib/data/orders";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { priceText } from "@/lib/pay/catalog";

const LIMIT = 50;

export interface AdminOrder {
  reference: string;
  uid: string;
  /** Null once the account is deleted */
  handle: string | null;
  /** Purchases are paused on the account after a chargeback */
  flagged: boolean;
  product: string;
  price: string;
  status: string;
  country: string | null;
  /** How the buyer paid, as Paystack names it: card, mobile_money, bank */
  channel: string | null;
  /** Paid with a test key: no real money moved */
  mode: "live" | "test";
  at: number;
}

async function present(docs: DocumentSnapshot[]): Promise<AdminOrder[]> {
  const db = adminDb();
  const uids = [...new Set(docs.map((doc) => String(doc.get("uid"))))];
  const users = uids.length
    ? await db.getAll(...uids.map((uid) => db.collection(COL.users).doc(uid)))
    : [];
  const byUid = new Map(users.map((user) => [user.id, user]));

  return docs.flatMap((doc) => {
    const amount = doc.get("amount");
    const currency = doc.get("currency");
    if (typeof amount !== "number" || (currency !== "USD" && currency !== "KES")) return [];
    const uid = String(doc.get("uid"));
    const user = byUid.get(uid);
    const handle = user?.get("handle");
    const created = doc.get("createdAt") as { toMillis?: () => number } | undefined;
    const country = doc.get("country");
    return [
      {
        reference: doc.id,
        uid,
        handle: typeof handle === "string" ? handle : null,
        flagged: Boolean(user?.get("payFlag")),
        product: String(doc.get("product")),
        price: priceText({ currency, amount }),
        status: String(doc.get("status")),
        country: typeof country === "string" ? country : null,
        channel: typeof doc.get("channel") === "string" ? String(doc.get("channel")) : null,
        mode: doc.get("mode") === "test" ? "test" : "live",
        at: typeof created?.toMillis === "function" ? created.toMillis() : 0,
      },
    ];
  });
}

export async function recentOrders(): Promise<AdminOrder[]> {
  const snap = await adminDb()
    .collection(COL.orders)
    .orderBy("createdAt", "desc")
    .limit(LIMIT)
    .get();
  return present(snap.docs);
}

export async function findOrderByReference(reference: string): Promise<AdminOrder[]> {
  const snap = await adminDb().collection(COL.orders).doc(reference).get();
  return snap.exists ? present([snap]) : [];
}

async function note(adminUid: string, action: string, reference: string): Promise<void> {
  await adminDb()
    .collection(COL.modLog)
    .doc()
    .create({
      targetType: "order",
      action,
      reference,
      actorUid: adminUid,
      at: FieldValue.serverTimestamp(),
    })
    .catch((error) => console.error("order log failed", error));
}

/** Takes back what a paid order granted. The money itself is refunded in the Paystack dashboard. */
export async function reverseByAdmin(
  adminUid: string,
  reference: string,
  kind: "refund" | "dispute",
): Promise<void> {
  const ref = adminDb().collection(COL.orders).doc(reference);
  const before = await ref.get();
  if (!before.exists) throw new HttpError(404, "No such order.");
  if (before.get("status") !== "paid")
    throw new HttpError(409, "Only a paid order can be reversed.");

  await reverseOrder([reference], kind);

  if ((await ref.get()).get("status") === "paid")
    throw new HttpError(409, "Nothing was reversed. Try again.");
  await note(adminUid, kind, reference);
}

/** Lets an account buy again after a chargeback was looked at */
export async function unflagByAdmin(adminUid: string, reference: string): Promise<void> {
  const order = await adminDb().collection(COL.orders).doc(reference).get();
  if (!order.exists) throw new HttpError(404, "No such order.");
  await adminDb()
    .collection(COL.users)
    .doc(String(order.get("uid")))
    .set({ payFlag: FieldValue.delete() }, { merge: true });
  await note(adminUid, "unflag", reference);
}
