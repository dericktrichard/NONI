export interface StoredObject {
  key: string;
  /** Milliseconds */
  modified: number;
  size: number;
}

/** Keys this app writes: characters/<slug>/<hash>.webp and users/<uid>/<avatar|banner>/<hash>.webp */
const KEY =
  /(?:characters\/[a-z0-9]+(?:-[a-z0-9]+)*|users\/[A-Za-z0-9_-]+\/(?:avatar|banner))\/[0-9a-f]{20}\.webp/g;

export const keysIn = (text: string): string[] => text.match(KEY) ?? [];

/** Collects every stored-image key found in any text value of a document, however deep and whatever the field is called */
export function collectKeys(value: unknown, into: Set<string>): void {
  if (typeof value === "string") {
    for (const key of keysIn(value)) into.add(key);
  } else if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, into);
  } else if (value !== null && typeof value === "object") {
    const proto = Object.getPrototypeOf(value) as unknown;
    if (proto !== Object.prototype && proto !== null) return;
    for (const item of Object.values(value)) collectKeys(item, into);
  }
}

/** Files nothing refers to, and that are old enough that no upload can still be on its way to being saved */
export function findOrphans(
  objects: readonly StoredObject[],
  referenced: ReadonlySet<string>,
  now: number,
  minAgeMs: number,
): StoredObject[] {
  return objects.filter((item) => !referenced.has(item.key) && now - item.modified >= minAgeMs);
}

const unescape = (value: string) =>
  value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const tag = (block: string, name: string): string | null =>
  new RegExp(`<${name}>([^<]*)</${name}>`).exec(block)?.[1] ?? null;

/** One page of an S3 style listing */
export function parseList(xml: string): { objects: StoredObject[]; next: string | null } {
  const objects: StoredObject[] = [];
  for (const match of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
    const block = match[1] ?? "";
    const key = tag(block, "Key");
    const modified = Date.parse(tag(block, "LastModified") ?? "");
    const size = Number(tag(block, "Size"));
    if (key && Number.isFinite(modified) && Number.isFinite(size)) {
      objects.push({ key: unescape(key), modified, size });
    }
  }
  const truncated = tag(xml, "IsTruncated") === "true";
  const token = tag(xml, "NextContinuationToken");
  return { objects, next: truncated && token ? unescape(token) : null };
}
