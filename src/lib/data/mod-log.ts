import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { toLogEntry, type LogEntry } from "@/lib/log/entry";

const LIMIT = 200;

/** Newest first. One read per entry, so the page asks for a fixed number and no more. */
export async function recentLog(): Promise<LogEntry[]> {
  const snap = await adminDb().collection(COL.modLog).orderBy("at", "desc").limit(LIMIT).get();
  return snap.docs.map((doc) => {
    const at = doc.get("at") as { toMillis?: () => number } | undefined;
    return toLogEntry(doc.id, doc.data(), typeof at?.toMillis === "function" ? at.toMillis() : 0);
  });
}
