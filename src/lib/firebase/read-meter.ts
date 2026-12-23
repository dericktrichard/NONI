import { DocumentReference, Firestore, Query, Transaction } from "firebase-admin/firestore";
import { collectionShape, createTally, formatTally } from "@/lib/firebase/read-tally";

/**
 * Development only, switched on with READ_METER=1 in .env.local. Prints which code reads which
 * collection, so a day of quota can be traced to the page that used it. It counts this process
 * only and never changes what a call returns.
 */
const STARTED = Symbol.for("noni.readMeter");
const FLUSH_MS = 1500;
const CALLER = /(src[\\/](?:lib|app|components)[\\/][^\s:)]+):(\d+)/;

type Call = (this: unknown, ...args: unknown[]) => Promise<unknown>;
type Count = (self: unknown, result: unknown, args: unknown[]) => [path: string, reads: number];

const pathOf = (value: unknown): string => {
  const holder = value as { path?: unknown; _queryOptions?: { collectionId?: unknown } } | null;
  if (typeof holder?.path === "string") return holder.path;
  const id = holder?._queryOptions?.collectionId;
  return typeof id === "string" ? id : "query";
};

function caller(): string {
  for (const line of (new Error().stack ?? "").split("\n")) {
    if (line.includes("read-meter")) continue;
    const found = CALLER.exec(line);
    if (found) return `${found[1]!.replaceAll("\\", "/")}:${found[2]}`;
  }
  return "";
}

export function startReadMeter(): void {
  const mark = globalThis as Record<symbol, unknown>;
  if (mark[STARTED]) return;
  mark[STARTED] = true;

  const tally = createTally();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    timer = undefined;
    const report = tally.take();
    if (report) console.log(formatTally(report));
  };

  const patch = (target: { prototype: object }, method: string, count: Count) => {
    const original = Reflect.get(target.prototype, method) as Call | undefined;
    if (typeof original !== "function") return;
    Reflect.set(target.prototype, method, async function (this: unknown, ...args: unknown[]) {
      const result = await original.apply(this, args);
      try {
        const [path, reads] = count(this, result, args);
        tally.add(`${caller()} ${path}`.trim(), reads);
        timer ??= setTimeout(flush, FLUSH_MS);
      } catch {
        // The meter must never break a read
      }
      return result;
    });
  };

  const snapshotReads = (result: unknown) =>
    Math.max(1, (result as { size?: number } | null)?.size ?? 1);

  patch(Query, "get", (self, result) => [
    collectionShape(pathOf(self), false),
    snapshotReads(result),
  ]);
  patch(DocumentReference, "get", (self) => [collectionShape(pathOf(self), true), 1]);
  patch(Firestore, "getAll", (_self, result, args) => [
    collectionShape(pathOf(args[0]), true),
    Array.isArray(result) ? result.length : 0,
  ]);
  patch(Transaction, "get", (_self, result, args) => {
    const ref = args[0];
    const isDocument = ref instanceof DocumentReference;
    return [collectionShape(pathOf(ref), isDocument), isDocument ? 1 : snapshotReads(result)];
  });

  console.log("[reads] Read meter on. Counts this dev server only, summarised every 1.5 seconds.");
}
