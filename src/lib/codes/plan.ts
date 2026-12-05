import { MAX_SEQUENCE, MAX_VARIANT, baseCode, variantCode } from "./format";

export interface CodeRecord {
  code: string;
  slug: string;
  /** The shared character: its entity, or its own slug when it has none */
  group: string;
  /** 0 for the main version */
  variant: number;
}

export interface CodeRow {
  slug: string;
  group: string;
}

export interface CodePlan {
  assignments: CodeRecord[];
  /** The next unused sequence number */
  next: number;
  /** Slugs that could not get a code because their character already has 99 versions */
  skipped: string[];
}

/**
 * Decides which code each new row gets. Pure: the caller supplies what already exists.
 * A slug that already has a code keeps it. The first row of a group takes the plain code,
 * later rows of the same group take V01, V02 and so on. Nothing is ever renumbered.
 */
export function planCodes(
  existing: readonly CodeRecord[],
  rows: readonly CodeRow[],
  next: number,
): CodePlan {
  const coded = new Set(existing.map((record) => record.slug));
  const groups = new Map<string, { base: string; top: number }>();
  for (const record of existing) {
    const known = groups.get(record.group);
    groups.set(record.group, {
      base: record.code.slice(0, 6),
      top: Math.max(known?.top ?? 0, record.variant),
    });
  }

  const assignments: CodeRecord[] = [];
  const skipped: string[] = [];

  for (const { slug, group } of rows) {
    if (coded.has(slug)) continue;
    coded.add(slug);

    const known = groups.get(group);
    if (!known) {
      if (next > MAX_SEQUENCE) throw new RangeError("The code space is used up.");
      const base = baseCode(next);
      next += 1;
      groups.set(group, { base, top: 0 });
      assignments.push({ code: base, slug, group, variant: 0 });
      continue;
    }
    if (known.top >= MAX_VARIANT) {
      skipped.push(slug);
      continue;
    }
    known.top += 1;
    assignments.push({
      code: variantCode(known.base, known.top),
      slug,
      group,
      variant: known.top,
    });
  }
  return { assignments, next, skipped };
}
