import { SLUG_RE } from "@/lib/firebase/paths";
import { slugify } from "@/lib/slug";
import type { IdolRow } from "@/lib/validation/idol";

const DAY_MS = 86_400_000;
export const ADULT_AGE = 18;
/** A reach number older than this is refused, so the board never rests on stale counts */
export const MAX_REACH_AGE_DAYS = 540;

export type IdolStatus = "new" | "exists" | "invalid";

export interface PlannedIdol {
  index: number;
  slug: string;
  name: string;
  status: IdolStatus;
  reason: string | null;
}

export type ReadyIdol = IdolRow & { slug: string };

export interface IdolPlan {
  items: PlannedIdol[];
  ready: ReadyIdol[];
}

export const idolSlug = (row: IdolRow): string => row.slug ?? slugify(row.name);

function parseDay(value: string): number {
  const [year, month, date] = value.split("-").map(Number) as [number, number, number];
  const time = Date.UTC(year, month - 1, date);
  const check = new Date(time);
  return check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === date
    ? time
    : NaN;
}

/** Whole years on the given day, or NaN when the date is not a real one */
export function ageOn(born: string, today: Date): number {
  const time = parseDay(born);
  if (Number.isNaN(time)) return NaN;
  const birth = new Date(time);
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const before =
    today.getUTCMonth() < birth.getUTCMonth() ||
    (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate());
  if (before) age -= 1;
  return age;
}

function rowIssue(row: IdolRow, today: Date): string | null {
  const age = ageOn(row.born, today);
  if (Number.isNaN(age)) return "The birth date is not a real date.";
  if (age < ADULT_AGE) return "Only adults can be added.";

  const platforms = row.reach.map((item) => item.platform);
  if (new Set(platforms).size !== platforms.length) return "A platform is listed twice.";

  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  for (const item of row.reach) {
    const read = parseDay(item.asOf);
    if (Number.isNaN(read)) return "A reach date is not a real date.";
    if (read > now) return "A reach date is in the future.";
    if ((now - read) / DAY_MS > MAX_REACH_AGE_DAYS)
      return "A reach number is older than 18 months. Read it again.";
  }
  return null;
}

/** Decides what each row would do. Pure: the caller supplies the slugs already stored and today's date. */
export function planIdolImport(
  rows: readonly IdolRow[],
  existing: ReadonlySet<string>,
  today: Date,
): IdolPlan {
  const seen = new Set<string>();
  const items: PlannedIdol[] = [];
  const ready: ReadyIdol[] = [];

  rows.forEach((row, index) => {
    const slug = idolSlug(row);
    const base = { index, slug, name: row.name };
    const refuse = (reason: string) => items.push({ ...base, status: "invalid", reason });

    if (!slug || slug.length > 80 || !SLUG_RE.test(slug)) {
      refuse("Could not make a valid slug. Set one by hand.");
      return;
    }
    const issue = rowIssue(row, today);
    if (issue) {
      refuse(issue);
      return;
    }
    if (seen.has(slug)) {
      refuse("Repeated in this file.");
      return;
    }
    seen.add(slug);

    if (existing.has(slug)) {
      items.push({ ...base, status: "exists", reason: "Already in the database, skipped." });
      return;
    }
    items.push({ ...base, status: "new", reason: null });
    ready.push({ ...row, slug });
  });

  return { items, ready };
}
