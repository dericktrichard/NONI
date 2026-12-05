import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { ASSIGN_LIMIT, assignCodes } from "@/lib/codes/store";
import { planCodes, type CodeRecord } from "@/lib/codes/plan";
import { COL } from "@/lib/firebase/paths";

/**
 * Gives every character without a code its code. Safe to run again at any time.
 *   npm run codes            dry run, changes nothing
 *   npm run codes -- --write assign the codes
 * Characters are taken in rank order (drafts last), so versions get V01, V02 in rank order.
 */
const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  console.error("Missing FIREBASE_ADMIN_* values in .env.local");
  process.exit(1);
}
if (getApps().length === 0) {
  initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}
const db = getFirestore();

async function main() {
  const write = process.argv.includes("--write");
  console.log("Project " + projectId + (write ? " (WRITE)" : " (dry run)"));

  const characters = await db.collection(COL.characters).select("entity", "rank").get();
  const rows = characters.docs
    .map((doc) => ({
      slug: doc.id,
      group: String(doc.get("entity") || doc.id),
      rank: typeof doc.get("rank") === "number" ? (doc.get("rank") as number) : Infinity,
    }))
    .sort((a, b) => a.rank - b.rank || a.slug.localeCompare(b.slug));

  const codes = await db.collection(COL.codes).select("slug", "group", "variant").get();
  const existing: CodeRecord[] = codes.docs.map((doc) => ({
    code: doc.id,
    slug: String(doc.get("slug")),
    group: String(doc.get("group")),
    variant: Number(doc.get("variant")) || 0,
  }));
  const coded = new Set(existing.map((record) => record.slug));
  const missing = rows.filter((row) => !coded.has(row.slug));
  console.log(
    characters.size + " characters, " + existing.length + " codes, " + missing.length + " without a code.",
  );

  if (!write) {
    const counter = await db.collection(COL.settings).doc("characterCodes").get();
    const preview = planCodes(existing, missing.slice(0, 10), Number(counter.get("next")) || 1);
    for (const record of preview.assignments) console.log("  " + record.code + "  " + record.slug);
    console.log("Dry run. Add --write to assign the codes.");
    return;
  }

  let made = 0;
  for (let i = 0; i < missing.length; i += ASSIGN_LIMIT) {
    made += (await assignCodes(db, missing.slice(i, i + ASSIGN_LIMIT))).length;
    console.log("  " + Math.min(i + ASSIGN_LIMIT, missing.length) + " of " + missing.length);
  }
  console.log("Done. " + made + " codes assigned.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
