import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { reverseOrder } from "@/lib/data/orders";
import { reversal, isProductId } from "@/lib/pay/catalog";

/**
 * Looks up an order and can reverse it by hand, the same way a refund or chargeback does.
 * Without --write it only shows what would happen.
 *   npm run order -- <reference>
 *   npm run order -- <reference> --refund --write --project=<id>
 */
async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const reference = args.find((arg) => !arg.startsWith("--"));
  const kind = args.includes("--dispute") ? "dispute" : args.includes("--refund") ? "refund" : null;
  const write = args.includes("--write");
  const confirmed = args
    .find((arg) => arg.startsWith("--project="))
    ?.slice("--project=".length);

  if (!reference || !/^noni_(?:[a-f0-9]{32}|[a-f0-9]{16})$/.test(reference)) {
    console.error("Usage: npm run order -- <noni_reference> [--refund|--dispute] [--write --project=<id>]");
    return 1;
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    console.error("Missing FIREBASE_ADMIN_* values. Run this with npm run order.");
    return 1;
  }
  if (write && confirmed !== projectId) {
    console.error(`Refusing to write. Add --project=${projectId} to confirm the target.`);
    return 1;
  }

  const app =
    getApps()[0] ??
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  const db = getFirestore(app);

  const order = await db.collection("orders").doc(reference).get();
  if (!order.exists) {
    console.error("No such order.");
    return 1;
  }
  const user = await db.collection("users").doc(String(order.get("uid"))).get();
  const created = order.get("createdAt") as { toDate?: () => Date } | undefined;

  console.log(`Order ${reference}`);
  console.log(`  status:   ${order.get("status")}`);
  console.log(`  product:  ${order.get("product")}`);
  console.log(`  amount:   ${order.get("amount")} ${order.get("currency")} (smallest unit)`);
  console.log(`  country:  ${order.get("country") ?? "unknown"}`);
  console.log(`  created:  ${created?.toDate?.().toISOString() ?? "unknown"}`);
  console.log(`  user:     ${order.get("uid")} (${user.get("handle") ?? "no handle"})`);

  if (!kind) return 0;

  const product = order.get("product");
  if (order.get("status") !== "paid" || !isProductId(product)) {
    console.error(`Only a paid order can be reversed. This one is ${order.get("status")}.`);
    return 1;
  }
  const bought = Number(user.get("bought")) || 0;
  const plusUntil = Number(user.get("plusUntil")) || 0;
  const taken = reversal(product, { bought, plusUntil });
  console.log(
    `  ${kind} would take ${taken.took} bought Glaze (of ${bought}) and move Plus from ${
      plusUntil ? new Date(plusUntil).toISOString().slice(0, 10) : "none"
    } to ${taken.plusUntil ? new Date(taken.plusUntil).toISOString().slice(0, 10) : "none"}.`,
  );
  if (!write) {
    console.log("Dry run. Add --write --project=" + projectId + " to apply.");
    return 0;
  }

  await reverseOrder([reference], kind);
  console.log(`Done. The order is now ${(await order.ref.get()).get("status")}.`);
  console.log("This does not send money back: refund the payment in the Paystack dashboard too.");
  return 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(error);
    process.exitCode = 1;
  },
);
