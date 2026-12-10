import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { orderRow, type OrderRow } from "@/lib/pay/orders-view";

const LIMIT = 30;

/** Newest first. Sorted here, so no extra database index is needed. */
export async function listOrders(uid: string): Promise<OrderRow[]> {
  const snap = await adminDb().collection(COL.orders).where("uid", "==", uid).limit(LIMIT).get();
  const now = Date.now();
  return snap.docs
    .flatMap((doc) => {
      const created = doc.get("createdAt") as { toMillis?: () => number } | undefined;
      const at = typeof created?.toMillis === "function" ? created.toMillis() : 0;
      const row = orderRow(doc.id, { ...doc.data(), at }, now);
      return row ? [row] : [];
    })
    .sort((a, b) => b.at - a.at);
}
