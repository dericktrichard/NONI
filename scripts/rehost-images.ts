import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Query } from "firebase-admin/firestore";
import { rehostValue } from "../src/lib/storage/hosts";

/**
 * Rewrites stored image addresses from the old host to the new one.
 *   Count:    npm run rehost-images -- --count --collections=all
 *   Dry run:  npm run rehost-images -- --collections=characters,idols
 *   Apply:    npm run rehost-images -- --collections=characters,idols --apply --project=<id>
 * Reads every document of the chosen collections. Safe to run again: only changed documents are written.
 */
const ALL = [
  "characters",
  "idols",
  "users",
  "lists",
  "matchups",
  "settings",
  "arguments",
  "fans",
  "characterImageSubmissions",
  "characterImageReports",
  "profileReports",
  "group:favourites",
  "group:idolFavourites",
];
const BATCH = 400;

const args = process.argv.slice(2);
const option = (name: string) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

async function main(): Promise<number> {
  const apply = args.includes("--apply");
  const countOnly = args.includes("--count");
  const from = (option("from") ?? process.env.R2_LEGACY_URL ?? "").replace(/\/+$/, "");
  const to = (option("to") ?? process.env.R2_PUBLIC_URL ?? "").replace(/\/+$/, "");
  const chosen = option("collections");

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    console.error("Missing FIREBASE_ADMIN_* values.");
    return 1;
  }
  if (!chosen) {
    console.error(`Add --collections=all or a list such as --collections=characters,idols\nKnown: ${ALL.join(", ")}`);
    return 1;
  }
  const names = chosen === "all" ? ALL : chosen.split(",").map((name) => name.trim());
  const unknown = names.filter((name) => !ALL.includes(name));
  if (unknown.length > 0) {
    console.error(`Unknown: ${unknown.join(", ")}`);
    return 1;
  }

  const app =
    getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  const db = getFirestore(app);
  const query = (name: string): Query =>
    name.startsWith("group:") ? db.collectionGroup(name.slice(6)) : db.collection(name);

  if (countOnly) {
    for (const name of names) console.log(`${name}: ${(await query(name).count().get()).data().count} documents`);
    return 0;
  }

  if (!/^https:\/\//.test(from) || !/^https:\/\//.test(to) || from === to) {
    console.error("Set R2_LEGACY_URL (old host) and R2_PUBLIC_URL (new host) to different https addresses.");
    return 1;
  }
  const confirmed = option("project");
  if (apply && confirmed !== projectId) {
    console.error(`Refusing to write. Add --project=${projectId} to confirm the target.`);
    return 1;
  }

  console.log(`Project ${projectId}. ${from} -> ${to}`);
  let total = 0;
  for (const name of names) {
    const snap = await query(name).get();
    const changes = snap.docs.flatMap((doc) => {
      const update: Record<string, unknown> = {};
      let found = 0;
      for (const [field, value] of Object.entries(doc.data())) {
        const next = rehostValue(value, from, to);
        if (next.changed > 0) {
          update[field] = next.value;
          found += next.changed;
        }
      }
      return found > 0 ? [{ ref: doc.ref, update, found }] : [];
    });
    const addresses = changes.reduce((sum, item) => sum + item.found, 0);
    console.log(`${name}: ${snap.size} read, ${changes.length} documents with ${addresses} old addresses`);
    total += changes.length;

    if (!apply) continue;
    for (let i = 0; i < changes.length; i += BATCH) {
      const batch = db.batch();
      for (const { ref, update } of changes.slice(i, i + BATCH)) batch.update(ref, update);
      await batch.commit();
    }
  }
  console.log(apply ? `Updated ${total} documents.` : `Dry run, nothing changed. ${total} documents would change.`);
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
