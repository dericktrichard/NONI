import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { setBoards } from "@/lib/data/standing";

/**
 * Puts public profiles on the leaderboards. Private profiles are left alone unless
 * --include-private is given, because that also makes them public. Prints a count first
 * and changes nothing without --write.
 */
async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const includePrivate = args.includes("--include-private");
  const confirmed = args
    .find((arg) => arg.startsWith("--project="))
    ?.slice("--project=".length);

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    console.error("Missing FIREBASE_ADMIN_* values. Run this with npm run boards.");
    return 1;
  }
  if (write && confirmed !== projectId) {
    console.error(`Refusing to write. Add --project=${projectId} to confirm the target.`);
    return 1;
  }

  const app =
    getApps()[0] ??
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  const users = await getFirestore(app).collection("users").get();

  const todo: { uid: string; wasPrivate: boolean }[] = [];
  let already = 0;
  let skippedPrivate = 0;
  for (const doc of users.docs) {
    if (typeof doc.get("handle") !== "string") continue;
    const wasPrivate = doc.get("private") === true;
    if (!wasPrivate && doc.get("boards") === true) {
      already += 1;
    } else if (wasPrivate && !includePrivate) {
      skippedPrivate += 1;
    } else {
      todo.push({ uid: doc.id, wasPrivate });
    }
  }

  console.log(
    `${todo.length} to change, ${already} already on the boards, ${skippedPrivate} private left alone.`,
  );
  if (!write) {
    console.log("Dry run. Add --write --project=" + projectId + " to apply.");
    return 0;
  }

  for (const { uid, wasPrivate } of todo) {
    if (wasPrivate) {
      await getFirestore(app).collection("users").doc(uid).set({ private: false }, { merge: true });
    }
    await setBoards(uid, true);
  }
  console.log("Done.");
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
