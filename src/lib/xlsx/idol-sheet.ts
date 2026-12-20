import type { Cell, SheetInput } from "./workbook";

export interface SheetIdolReach {
  platform: string;
  count: number;
  asOf: string;
}

/** One idol as a row of the admin spreadsheet. The full birth date is never stored, only the year. */
export interface SheetIdol {
  slug: string;
  name: string;
  category: string;
  bornYear: number | null;
  aliases: readonly string[];
  summary: string;
  reach: readonly SheetIdolReach[];
  audience: number | null;
  score: number | null;
  tier: string;
  favourites: number;
  status: "draft" | "published";
  imageCredit: string;
  hasImage: boolean;
}

export const IDOL_HEADERS = [
  "Slug",
  "Name",
  "Category",
  "Born year",
  "Aliases",
  "Summary",
  "Reach",
  "Audience",
  "Score",
  "Tier",
  "Favourites",
  "Status",
  "Image credit",
  "Has image",
] as const;

const WIDTHS = [24, 26, 18, 10, 30, 48, 44, 14, 10, 16, 11, 11, 28, 10];

/** "platform:count@day; platform:count@day". A semicolon inside an alias becomes a comma. */
export const encodeReach = (items: readonly SheetIdolReach[]): string =>
  items.map((item) => item.platform + ":" + item.count + "@" + item.asOf).join("; ");

export function idolSheet(rows: readonly SheetIdol[]): SheetInput {
  const body: Cell[][] = rows.map((row) => [
    row.slug,
    row.name,
    row.category,
    row.bornYear,
    row.aliases.map((alias) => alias.replace(/;/g, ",")).join("; "),
    row.summary,
    encodeReach(row.reach),
    row.audience,
    row.score,
    row.tier,
    row.favourites,
    row.status,
    row.imageCredit,
    row.hasImage ? "yes" : "no",
  ]);
  return { name: "Idols", header: IDOL_HEADERS, rows: body, widths: WIDTHS };
}
