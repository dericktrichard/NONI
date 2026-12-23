import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { characterKeys } from "../src/lib/search-keys";

/**
 * Adds every character's tags to its search keys, so tags can be searched.
 * Safe to run again: it only writes the documents whose keys change. It reads each character once.
 *   Dry run:  tsx scripts/backfill-search-keys.ts
 *   Apply:    tsx scripts/backfill-search-keys.ts --apply --project=<id>
 */
const BATCH = 400;

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const confirmed = args.find((arg) => arg.startsWith("--project="))?.slice("--project=".length);

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    console.error("Missing FIREBASE_ADMIN_* values.");
    return 1;
  }
  if (apply && confirmed !== projectId) {
    console.error(`Refusing to write. Add --project=${projectId} to confirm the target.`);
    return 1;
  }

  const app =
    getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  const db = getFirestore(app);

  const snap = await db
    .collection("characters")
    .select("name", "aliases", "verseName", "tags", "searchKeys")
    .get();

  const changes = snap.docs.flatMap((doc) => {
    const keys = characterKeys({
      name: String(doc.get("name") ?? ""),
      aliases: strings(doc.get("aliases")),
      verse: String(doc.get("verseName") ?? ""),
      tags: strings(doc.get("tags")),
    });
    return same(keys, strings(doc.get("searchKeys"))) ? [] : [{ ref: doc.ref, keys }];
  });

  console.log(`Project ${projectId}. Characters read: ${snap.size}. Search keys to update: ${changes.length}`);
  if (!apply) {
    console.log(`Dry run, nothing changed. Add --apply --project=${projectId} to do it.`);
    return 0;
  }

  for (let i = 0; i < changes.length; i += BATCH) {
    const batch = db.batch();
    for (const { ref, keys } of changes.slice(i, i + BATCH)) batch.update(ref, { searchKeys: keys });
    await batch.commit();
  }
  console.log(`Updated: ${changes.length}`);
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
