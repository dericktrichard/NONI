import "server-only";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { LEGAL } from "@/config/legal";
import { adminDb } from "@/lib/firebase/admin";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { COL } from "@/lib/firebase/paths";
import { mailConfig } from "@/lib/mail/config";
import { receiptMail } from "@/lib/mail/receipt";
import { sendMail } from "@/lib/mail/send";
import { isProductId, priceText } from "@/lib/pay/catalog";
import { ORDER_REF } from "@/lib/pay/events";
import { siteUrl } from "@/lib/seo/site-url";

/** An order paid longer ago than this is never mailed, so a late repeat of an old event stays quiet */
const FRESH_MS = 60 * 60_000;

/**
 * Thanks the buyer of a paid order, once. The order is claimed in a transaction before sending, so the
 * webhook, the return page and the daily sweep can all call this and only one email goes out. Orders
 * made with a test key are skipped unless MAIL_TEST_ORDERS is 1. A failure is recorded on the order.
 */
export async function thankBuyer(references: readonly string[]): Promise<void> {
  const mail = mailConfig();
  if (!mail) return;

  const db = adminDb();
  for (const reference of references.filter((value) => ORDER_REF.test(value))) {
    const ref = db.collection(COL.orders).doc(reference);
    const order = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists || snap.get("status") !== "paid" || snap.get("emailedAt")) return null;
      if (snap.get("mode") !== "live" && process.env.MAIL_TEST_ORDERS !== "1") return null;
      const paid = snap.get("paidAt") as { toMillis?: () => number } | undefined;
      if (typeof paid?.toMillis !== "function" || Date.now() - paid.toMillis() > FRESH_MS)
        return null;
      tx.update(ref, { emailedAt: Timestamp.now() });
      return snap.data() ?? null;
    });
    if (!order) continue;

    const product = order.product;
    if (!isProductId(product)) return;
    const uid = String(order.uid);
    const [profile, account] = await Promise.all([
      db.collection(COL.users).doc(uid).get(),
      adminAuth().getUser(uid),
    ]);
    const handle = profile.get("handle");
    const mailBody = receiptMail({
      handle: typeof handle === "string" ? handle : null,
      product,
      paid: priceText({
        currency: order.currency === "KES" ? "KES" : "USD",
        amount: Number(order.amount),
      }),
      reference,
      site: siteUrl(),
      contact: LEGAL.contact,
    });

    const sent = account.email
      ? await sendMail(mail, { to: account.email, ...mailBody, key: "receipt-" + reference })
      : false;
    if (!sent) {
      await ref
        .update({ emailedAt: FieldValue.delete(), emailFailed: true })
        .catch((error) => console.error("could not record a failed receipt", error));
    }
    return;
  }
}
