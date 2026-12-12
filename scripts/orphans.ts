import { getR2Env } from "@/lib/env.r2";
import { adminDb } from "@/lib/firebase/admin";
import { collectKeys, findOrphans } from "@/lib/storage/orphans";
import { deleteCharacterImage, deleteUserImage, listStored } from "@/lib/storage/r2";

/**
 * Finds image files in R2 that nothing refers to. Prints them by default.
 *   npm run orphans
 *   npm run orphans -- --delete --project=<firebase project id> [--min-age-hours=24]
 * Every text value in these collections is searched for a stored image address, whatever the field is called.
 */
const COLLECTIONS = [
  "characters",
  "users",
  "lists",
  "matchups",
  "settings",
  "characterImageSubmissions",
  "characterImageReports",
  "profileReports",
];
const SHOWN = 40;
const HOUR = 3_600_000;

const args = process.argv.slice(2);
const option = (name: string) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

async function main() {
  const remove = args.includes("--delete");
  const hours = Number(option("min-age-hours") ?? 24);
  if (!Number.isFinite(hours) || hours < 1) throw new Error("--min-age-hours must be 1 or more.");

  if (remove) {
    const project = option("project");
    if (!project || project !== process.env.FIREBASE_ADMIN_PROJECT_ID)
      throw new Error("Deleting needs --project=<the project id in .env.local>.");
  }

  const db = adminDb();
  const referenced = new Set<string>();
  const scan = async (label: string, docs: { data(): unknown }[]) => {
    for (const doc of docs) collectKeys(doc.data(), referenced);
    console.log(`  ${label}: ${docs.length} documents`);
  };

  console.log("Reading what refers to images");
  for (const name of COLLECTIONS) await scan(name, (await db.collection(name).get()).docs);
  await scan("favourites", (await db.collectionGroup("favourites").get()).docs);

  const stored = await listStored();
  console.log(`${stored.length} files in storage, ${referenced.size} in use`);
  if (referenced.size === 0 && stored.length > 0)
    throw new Error("Nothing refers to any image, which looks wrong. Nothing was changed.");

  const orphans = findOrphans(stored, referenced, Date.now(), hours * HOUR);
  const bytes = orphans.reduce((sum, item) => sum + item.size, 0);
  console.log(`${orphans.length} unused files older than ${hours} hours (${(bytes / 1024).toFixed(0)} KB)`);
  for (const item of orphans.slice(0, SHOWN)) {
    const days = Math.floor((Date.now() - item.modified) / (24 * HOUR));
    console.log(`  ${item.key} (${days} days old)`);
  }
  if (orphans.length > SHOWN) console.log(`  and ${orphans.length - SHOWN} more`);

  if (!remove) {
    console.log("Dry run. Add --delete --project=<id> to remove them.");
    return;
  }

  const base = getR2Env().publicUrl;
  let done = 0;
  for (const item of orphans) {
    const url = `${base}/${item.key}`;
    try {
      await (item.key.startsWith("users/") ? deleteUserImage(url) : deleteCharacterImage(url));
      done += 1;
    } catch (error) {
      console.error(`could not delete ${item.key}`, error);
    }
  }
  console.log(`Deleted ${done} of ${orphans.length}.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
