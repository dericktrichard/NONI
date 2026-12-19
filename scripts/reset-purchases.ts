import { writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, type QueryDocumentSnapshot } from "firebase-admin/firestore";

/**
 * Clears what test payments left behind: bought Glaze, Plus, the welcome flag and the order records.
 * Earned Glaze is never touched. Without --apply it only lists what it would do.
 *   npm run reset-purchases
 *   npm run reset-purchases -- --apply --project=<id> [--counters]
 * --counters also empties the economy counters (they restart from zero).
 * The backup is written to your home folder, outside the repository, because it holds account data.
 */
const BATCH = 200;
/** What a new account starts with, for the ledger line of an account that never stored a balance */
const START = 100;

const replacer = (_key: string, value: unknown): unknown => {
  const date = (value as { toDate?: () => Date } | null)?.toDate;
  return typeof date === "function" ? (value as { toDate: () => Date }).toDate().toISOString() : value;
};

const day = (ms: number) => (ms > 0 ? new Date(ms).toISOString().slice(0, 10) : "none");

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const counters = args.includes("--counters");
  const confirmed = args.find((arg) => arg.startsWith("--project="))?.slice("--project=".length);

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    console.error("Missing FIREBASE_ADMIN_* values. Run this with npm run reset-purchases.");
    return 1;
  }
  if (apply && confirmed !== projectId) {
    console.error(`Refusing to write. Add --project=${projectId} to confirm the target.`);
    return 1;
  }

  const app =
    getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  const db = getFirestore(app);

  const accounts = new Map<string, QueryDocumentSnapshot>();
  for (const query of [
    db.collection("users").where("bought", ">", 0),
    db.collection("users").where("plusUntil", ">", 0),
    db.collection("users").where("plusWelcome", "==", true),
  ]) {
    for (const doc of (await query.get()).docs) accounts.set(doc.id, doc);
  }
  const orders = await db.collection("orders").get();
  const economy = (await db.collection("economy").count().get()).data().count;

  console.log(`Project ${projectId}. Accounts with bought Glaze, Plus or the welcome flag: ${accounts.size}`);
  for (const doc of accounts.values()) {
    console.log(
      `  ${String(doc.get("handle") ?? "(no handle)").padEnd(22)} bought ${String(Number(doc.get("bought")) || 0).padStart(7)}   plus until ${day(Number(doc.get("plusUntil")) || 0)}`,
    );
  }
  const byStatus = new Map<string, number>();
  for (const doc of orders.docs) {
    const status = String(doc.get("status"));
    byStatus.set(status, (byStatus.get(status) ?? 0) + 1);
  }
  console.log(
    `Orders to delete: ${orders.size}` +
      (orders.size ? ` (${[...byStatus].map(([s, n]) => `${s} ${n}`).join(", ")})` : ""),
  );
  console.log(`Economy counter documents: ${economy}${counters ? " (will be deleted)" : " (kept; add --counters to reset)"}`);

  if (!apply) {
    console.log(`\nDry run, nothing changed. Add --apply --project=${projectId} to do it.`);
    return 0;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backup = join(homedir(), `noni-purchases-backup-${stamp}.json`);
  writeFileSync(
    backup,
    JSON.stringify(
      {
        users: [...accounts.values()].map((doc) => ({ id: doc.id, data: doc.data() })),
        orders: orders.docs.map((doc) => ({ id: doc.id, data: doc.data() })),
      },
      replacer,
      2,
    ),
  );
  console.log(`\nBackup written to ${backup}`);

  const list = [...accounts.values()];
  for (let i = 0; i < list.length; i += BATCH) {
    const batch = db.batch();
    for (const doc of list.slice(i, i + BATCH)) {
      const bought = Number(doc.get("bought")) || 0;
      const stored = doc.get("glaze");
      batch.set(
        doc.ref,
        {
          bought: 0,
          plusUntil: 0,
          plusWelcome: FieldValue.delete(),
          payFlag: FieldValue.delete(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      if (bought > 0) {
        batch.set(doc.ref.collection("ledger").doc(`reset-${stamp}`), {
          amount: -bought,
          wanted: -bought,
          stake: 0,
          reason: "test purchases cleared",
          balanceAfter: typeof stored === "number" ? stored : START,
          source: "refund",
          ref: "reset",
          earnedChange: 0,
          boughtChange: -bought,
          createdAt: FieldValue.serverTimestamp(),
        });
      }
    }
    await batch.commit();
  }
  console.log(`Accounts cleared: ${list.length}`);

  const remove = async (docs: QueryDocumentSnapshot[]) => {
    for (let i = 0; i < docs.length; i += 400) {
      const batch = db.batch();
      for (const doc of docs.slice(i, i + 400)) batch.delete(doc.ref);
      await batch.commit();
    }
  };
  await remove(orders.docs);
  console.log(`Orders deleted: ${orders.size}`);
  if (counters) {
    const snap = await db.collection("economy").get();
    await remove(snap.docs);
    console.log(`Economy counter documents deleted: ${snap.size}`);
  }
  console.log("Done. Earned Glaze was not touched.");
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
