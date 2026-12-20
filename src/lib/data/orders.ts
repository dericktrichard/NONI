import "server-only";
import { randomBytes } from "node:crypto";
import { FieldValue, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpError } from "@/lib/data/feats";
import { thankBuyer } from "@/lib/data/order-mail";
import { adminDb } from "@/lib/firebase/admin";
import { adminAuth } from "@/lib/firebase/admin-auth";
import { COL } from "@/lib/firebase/paths";
import { GLAZE } from "@/lib/glaze/rules";
import { refundCounts, saleCounts } from "@/lib/glaze/counts";
import { bumpEconomy } from "@/lib/glaze/economy";
import { writeLedger } from "@/lib/glaze/ledger";
import {
  PRODUCTS,
  isProductId,
  quote,
  reversal,
  underpaid,
  type ProductId,
  type Region,
} from "@/lib/pay/catalog";
import { payConfig, type PayConfig } from "@/lib/pay/config";
import { initialize, verify } from "@/lib/pay/paystack";
import { SWEEP, sweepAction } from "@/lib/pay/sweep";
import { PLUS } from "@/lib/plus/rules";
import { planGrant } from "@/lib/plus/grant";
import { siteUrl } from "@/lib/seo/site-url";

const LEDGER = "ledger";

const amountOf = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

/** Two capital letters or nothing, so a header can never put odd text in an order */
const countryOf = (value: string | null): string | null =>
  value && /^[A-Za-z]{2}$/.test(value) ? value.toUpperCase() : null;

/** Creates a pending order and returns the hosted checkout address. Nothing is granted yet. */
export async function startCheckout(
  uid: string,
  product: ProductId,
  country: string | null,
): Promise<string> {
  const config = payConfig();
  if (!config) throw new HttpError(503, "Payments are not open yet.");

  const db = adminDb();
  const user = await db.collection(COL.users).doc(uid).get();
  if (typeof user.get("handle") !== "string")
    throw new HttpError(409, "Choose a handle first.");
  if (user.get("payFlag"))
    throw new HttpError(403, "Purchases are paused on this account. Write to us.");

  const email = (await adminAuth().getUser(uid)).email;
  if (!email) throw new HttpError(409, "Your account needs an email address to pay.");

  const code = countryOf(country);
  const price = quote(product, code);
  const reference = `noni_${randomBytes(8).toString("hex")}`;
  const orderRef = db.collection(COL.orders).doc(reference);

  await orderRef.create({
    uid,
    product,
    amount: price.amount,
    currency: price.currency,
    region: price.region,
    country: code,
    status: "pending",
    createdAt: Timestamp.now(),
  });

  try {
    return await initialize(config.secret, {
      email,
      amount: price.amount,
      currency: price.currency,
      reference,
      callback: `${siteUrl()}/pay/return`,
      product,
      uid,
    });
  } catch (error) {
    await orderRef.update({ status: "failed" }).catch(() => undefined);
    throw error;
  }
}

async function findOrder(references: readonly string[]): Promise<DocumentSnapshot | null> {
  for (const reference of references) {
    const snap = await adminDb().collection(COL.orders).doc(reference).get();
    if (snap.exists) return snap;
  }
  return null;
}

/**
 * A payment was announced. Ask Paystack, compare with what we asked for, then grant once.
 * Repeating the same announcement does nothing: the order status and the ledger id both stop it.
 */
async function settleOrder(
  references: readonly string[],
  config: PayConfig,
): Promise<void> {
  const order = await findOrder(references);
  if (!order) {
    console.error("payment for an unknown order", references);
    return;
  }
  if (!SETTLEABLE.has(String(order.get("status")))) return;

  const check = await verify(config.secret, order.id);
  if (
    !check.paid ||
    check.amount !== order.get("amount") ||
    check.currency !== order.get("currency")
  ) {
    console.error("payment does not match its order", order.id);
    await order.ref.update({ status: "review", updatedAt: Timestamp.now() });
    return;
  }
  if (underpaid(order.get("region") as Region, check.country)) {
    // The card was issued in a dearer region than the price charged: staff decide, nothing is granted
    console.error("card country does not match the price region", order.id);
    await order.ref.update({
      status: "review",
      cardCountry: check.country,
      updatedAt: Timestamp.now(),
    });
    return;
  }

  const db = adminDb();
  const userRef = db.collection(COL.users).doc(String(order.get("uid")));
  const entryRef = userRef.collection(LEDGER).doc(`order-${order.id}`);

  await db.runTransaction(async (tx) => {
    const [fresh, user, entry] = await Promise.all([
      tx.get(order.ref),
      tx.get(userRef),
      tx.get(entryRef),
    ]);
    const product = fresh.get("product");
    if (!SETTLEABLE.has(String(fresh.get("status"))) || entry.exists || !isProductId(product))
      return;
    if (!user.exists) {
      tx.update(order.ref, { status: "review", updatedAt: Timestamp.now() });
      return;
    }

    const item = PRODUCTS[product];
    const now = Date.now();
    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const bought = amountOf(user.get("bought"), 0);
    let nextBought = bought;
    const changes: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };

    if (item.kind === "glaze") {
      nextBought += item.glaze;
    } else {
      const plan = planGrant(user.data() ?? {}, now, item.days);
      changes.plusUntil = plan.until;
      if (plan.welcome) {
        changes.plusWelcome = true;
        nextBought += PLUS.welcomeBought;
        writeLedger(tx, userRef, {
          id: "plus-welcome",
          amount: PLUS.welcomeBought,
          reason: "plus welcome",
          balanceAfter: earned + nextBought,
          source: "welcome",
          ref: order.id,
          earnedChange: 0,
          boughtChange: PLUS.welcomeBought,
        });
      }
    }

    changes.bought = nextBought;
    tx.set(userRef, changes, { merge: true });
    const granted = item.kind === "glaze" ? item.glaze : 0;
    writeLedger(tx, userRef, {
      id: entryRef.id,
      amount: granted,
      reason: `purchase ${product}`,
      balanceAfter: earned + nextBought,
      source: "purchase",
      ref: order.id,
      earnedChange: 0,
      boughtChange: granted,
    });
    tx.update(order.ref, {
      status: "paid",
      paidAt: Timestamp.now(),
      cardCountry: check.country,
      channel: check.channel,
      mode: config.live ? "live" : "test",
    });
    // A payment made with a test key never counts as money in
    bumpEconomy(
      tx,
      db,
      config.live
        ? saleCounts({
        product,
        currency: String(fresh.get("currency")),
        amount: Number(fresh.get("amount")),
        region: String(fresh.get("region")),
        channel: check.channel,
      })
        : {},
    );
  });
}

/**
 * The buyer is back from checkout. Ask Paystack about this one order and settle it now, so a
 * missed or late webhook never leaves a paid order waiting. The same checks and the same single
 * grant apply, and only the order's own buyer can ask.
 */
export async function confirmOrder(uid: string, reference: string): Promise<string> {
  const config = payConfig();
  if (!config) throw new HttpError(503, "Payments are not open yet.");

  const ref = adminDb().collection(COL.orders).doc(reference);
  const order = await ref.get();
  if (!order.exists || order.get("uid") !== uid) throw new HttpError(404, "Order not found.");

  if (order.get("status") === "pending") {
    const check = await verify(config.secret, reference);
    if (check.paid) await settlePaid([reference], config);
  }
  return String((await ref.get()).get("status"));
}

const SETTLEABLE = new Set(["pending", "failed"]);

/** Settles the order, then thanks the buyer once. A failed email never undoes or delays the grant. */
export async function settlePaid(
  references: readonly string[],
  config: PayConfig,
): Promise<void> {
  await settleOrder(references, config);
  await thankBuyer(references).catch((error) => console.error("receipt email failed", error));
}

/**
 * A backstop for a missed announcement and a closed browser tab: asks Paystack about the oldest open
 * orders and settles the ones that were paid. An order nobody paid in a week is closed as failed.
 */
export async function sweepPending(
  config: PayConfig,
): Promise<{ checked: number; settled: number; expired: number }> {
  const snap = await adminDb()
    .collection(COL.orders)
    .where("status", "==", "pending")
    .orderBy("createdAt")
    .limit(SWEEP.limit)
    .get();

  const result = { checked: 0, settled: 0, expired: 0 };
  for (const doc of snap.docs) {
    const created = doc.get("createdAt") as { toMillis?: () => number } | undefined;
    const age =
      typeof created?.toMillis === "function"
        ? Date.now() - created.toMillis()
        : Number.POSITIVE_INFINITY;
    // Oldest first, so the first order that is too new ends the run
    if (sweepAction(age, false) === "skip") break;

    result.checked += 1;
    try {
      const paid = await verify(config.secret, doc.id).then(
        (check) => check.paid,
        (error) => {
          console.error("could not check an order", doc.id, error);
          return false;
        },
      );
      const action = sweepAction(age, paid);
      if (action === "settle") {
        await settlePaid([doc.id], config);
        result.settled += 1;
      } else if (action === "expire") {
        await doc.ref.update({ status: "failed", updatedAt: Timestamp.now() });
        result.expired += 1;
      }
    } catch (error) {
      console.error("could not settle an order", doc.id, error);
    }
  }
  return result;
}

/**
 * A refund or chargeback. Takes back what is still there: unspent bought Glaze, or 30 days of Plus.
 * A chargeback also pauses further purchases on the account until someone looks at it.
 */
export async function reverseOrder(
  references: readonly string[],
  kind: "refund" | "dispute",
): Promise<void> {
  const order = await findOrder(references);
  if (!order) {
    console.error("reversal for an unknown order", references);
    return;
  }

  const db = adminDb();
  const userRef = db.collection(COL.users).doc(String(order.get("uid")));
  const entryRef = userRef.collection(LEDGER).doc(`reverse-${order.id}`);

  await db.runTransaction(async (tx) => {
    const [fresh, user, entry] = await Promise.all([
      tx.get(order.ref),
      tx.get(userRef),
      tx.get(entryRef),
    ]);
    const product = fresh.get("product");
    if (fresh.get("status") !== "paid" || entry.exists || !isProductId(product)) return;

    const earned = amountOf(user.get("glaze"), GLAZE.start);
    const taken = reversal(product, {
      bought: amountOf(user.get("bought"), 0),
      plusUntil: amountOf(user.get("plusUntil"), 0),
    });
    tx.set(
      userRef,
      {
        bought: taken.bought,
        plusUntil: taken.plusUntil,
        ...(kind === "dispute" ? { payFlag: "dispute" } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    writeLedger(tx, userRef, {
      id: entryRef.id,
      amount: -taken.took,
      reason: `${kind} ${product}`,
      balanceAfter: earned + taken.bought,
      source: "refund",
      ref: order.id,
      earnedChange: 0,
      boughtChange: -taken.took,
    });
    tx.update(order.ref, {
      status: kind === "refund" ? "refunded" : "disputed",
      updatedAt: Timestamp.now(),
    });
    bumpEconomy(
      tx,
      db,
      fresh.get("mode") === "test"
        ? {}
        : refundCounts({
            product,
            currency: String(fresh.get("currency")),
            amount: Number(fresh.get("amount")),
          }),
    );
  });
}
