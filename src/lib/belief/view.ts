import { PLATFORMS, type Platform, type Reach } from "@/lib/belief/rules";

/** One row of the public ranking */
export interface IdolSummary {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  tier: string;
  tierIndex: number;
  score: number;
  audience: number;
  rank: number;
  /** Places moved at the last recount. Positive means up. */
  trend: number;
  imageUrl: string | null;
}

export interface IdolView extends IdolSummary {
  aliases: string[];
  summary: string;
  reach: Reach[];
  points: number;
  bonus: number;
  favourites: number;
  imageCredit: string | null;
  imageSource: string | null;
}

export interface IdolAdminRow {
  slug: string;
  name: string;
  categoryName: string;
  tier: string;
  score: number;
  audience: number;
  rank: number | null;
  draft: boolean;
  /** The oldest reach date, so the numbers that need reading again stand out */
  oldestAsOf: string;
}

export const IDOL_SUMMARY_FIELDS = [
  "name",
  "categoryId",
  "categoryName",
  "tier",
  "tierIndex",
  "score",
  "audience",
  "beliefRank",
  "previousRank",
  "imageUrl",
] as const;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
const link = (value: unknown): string | null =>
  typeof value === "string" && value.startsWith("https://") ? value : null;

/** Keeps only well formed entries, so one bad record cannot break a page */
export function readReach(value: unknown): Reach[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): Reach[] => {
    const entry = item as Record<string, unknown> | null;
    const count = finite(entry?.count);
    const source = link(entry?.source);
    const platform = entry?.platform;
    if (
      count === null ||
      count < 0 ||
      !source ||
      typeof entry?.asOf !== "string" ||
      !(PLATFORMS as readonly unknown[]).includes(platform)
    )
      return [];
    return [{ platform: platform as Platform, count, asOf: entry.asOf, source }];
  });
}

export function toIdolSummary(id: string, data: Record<string, unknown>): IdolSummary | null {
  const name = text(data.name);
  const rank = finite(data.beliefRank);
  if (!name || rank === null || data.draft === true) return null;
  const previous = finite(data.previousRank);
  return {
    id,
    name,
    categoryId: text(data.categoryId),
    categoryName: text(data.categoryName),
    tier: text(data.tier),
    tierIndex: finite(data.tierIndex) ?? 0,
    score: finite(data.score) ?? 0,
    audience: finite(data.audience) ?? 0,
    rank,
    trend: previous === null ? 0 : previous - rank,
    imageUrl: link(data.imageUrl),
  };
}

export function toIdolView(id: string, data: Record<string, unknown>): IdolView | null {
  const summary = toIdolSummary(id, data);
  if (!summary) return null;
  return {
    ...summary,
    aliases: Array.isArray(data.aliases) ? data.aliases.map(String) : [],
    summary: text(data.summary),
    reach: readReach(data.reach),
    points: finite(data.points) ?? 0,
    bonus: finite(data.bonus) ?? 0,
    favourites: finite(data.favourites) ?? 0,
    imageCredit: text(data.imageCredit) || null,
    imageSource: link(data.imageSource),
  };
}

const trim = (value: number) => String(Math.round(value * 10) / 10);

/** 1,234,567 becomes 1.2M */
export function formatAudience(count: number): string {
  if (count >= 1e9) return `${trim(count / 1e9)}B`;
  if (count >= 1e6) return `${trim(count / 1e6)}M`;
  if (count >= 1e3) return `${trim(count / 1e3)}K`;
  return String(Math.round(count));
}
