import { HAX_KIND_LIST } from "@/config/combat";
import { MEDIA_TYPES } from "@/config/media";
import { AP_TIERS, SPEED_LEVELS } from "@/config/scales";
import { idolSheet, type SheetIdol } from "./idol-sheet";
import { columnLetters, writeWorkbook, type Cell } from "./workbook";

export interface SheetAbility {
  kind: string;
  power: string;
}

/** One character as a row of the admin spreadsheet */
export interface SheetCharacter {
  code: string;
  slug: string;
  name: string;
  verse: string;
  media: string;
  /** Empty unless this row is one version of a shared character */
  entity: string;
  continuity: string;
  attackPotency: string;
  durability: string;
  speed: string;
  dimension: number | null;
  aliases: readonly string[];
  tags: readonly string[];
  hax: readonly SheetAbility[];
  resistances: readonly SheetAbility[];
  status: "draft" | "published";
  rank: number | null;
  imageCredit: string;
  hasImage: boolean;
}

export const CHARACTER_HEADERS = [
  "Code",
  "Slug",
  "Name",
  "Verse",
  "Medium",
  "Entity",
  "Continuity",
  "Attack potency",
  "Durability",
  "Speed",
  "Dimension",
  "Aliases",
  "Tags",
  "Hax",
  "Resistances",
  "Status",
  "Rank",
  "Image credit",
  "Has image",
] as const;

const WIDTHS = [11, 24, 26, 22, 12, 20, 14, 14, 12, 18, 10, 30, 30, 36, 36, 11, 7, 28, 10];
/** Dropdown rows: far more than the roster, so rows added at the bottom get them too */
const LAST_ROW = 5000;

/** A semicolon splits a list, so one inside an item is turned into a comma */
export const encodeList = (items: readonly string[]): string =>
  items.map((item) => item.replace(/;/g, ",")).join("; ");

export const decodeList = (text: string): string[] =>
  text
    .split(";")
    .map((item) => item.trim())
    .filter((item) => item !== "");

export const encodeAbilities = (items: readonly SheetAbility[]): string =>
  items.map((item) => item.kind + ":" + item.power).join("; ");

/** "kind:power; kind:power". Returns null when any entry is not in that form. */
export function decodeAbilities(text: string): SheetAbility[] | null {
  const out: SheetAbility[] = [];
  for (const part of decodeList(text)) {
    const at = part.indexOf(":");
    const kind = part.slice(0, at).trim();
    const power = part.slice(at + 1).trim();
    if (at < 1 || kind === "" || power === "") return null;
    out.push({ kind, power });
  }
  return out;
}

function header(name: (typeof CHARACTER_HEADERS)[number]): number {
  return CHARACTER_HEADERS.indexOf(name);
}

/** The Characters and Lists sheets, plus an Idols sheet when idols are given. Importing reads only Characters. */
export function buildCharacterWorkbook(rows: readonly SheetCharacter[], idols?: readonly SheetIdol[]): Buffer {
  const body: Cell[][] = rows.map((r) => [
    r.code,
    r.slug,
    r.name,
    r.verse,
    r.media,
    r.entity,
    r.continuity,
    r.attackPotency,
    r.durability,
    r.speed,
    r.dimension,
    encodeList(r.aliases),
    encodeList(r.tags),
    encodeAbilities(r.hax),
    encodeAbilities(r.resistances),
    r.status,
    r.rank,
    r.imageCredit,
    r.hasImage ? "yes" : "no",
  ]);

  const lists = [
    ["Medium", MEDIA_TYPES],
    ["Tier", AP_TIERS.map((tier) => tier.id)],
    ["Speed", SPEED_LEVELS],
    ["Hax kind", HAX_KIND_LIST],
  ] as const;
  const depth = Math.max(...lists.map(([, values]) => values.length));
  const listRows: Cell[][] = Array.from({ length: depth }, (_, i) =>
    lists.map(([, values]) => values[i] ?? null),
  );

  const range = (column: number) =>
    "Lists!$" + columnLetters(column) + "$2:$" + columnLetters(column) + "$" + (lists[column]![1].length + 1);
  const dropdown = (name: (typeof CHARACTER_HEADERS)[number], list: number) => {
    const letter = columnLetters(header(name));
    return { range: letter + "2:" + letter + LAST_ROW, list: range(list) };
  };

  const extra = idols ? [idolSheet(idols)] : [];

  return writeWorkbook([
    {
      name: "Characters",
      header: CHARACTER_HEADERS,
      rows: body,
      widths: WIDTHS,
      validations: [
        dropdown("Medium", 0),
        dropdown("Attack potency", 1),
        dropdown("Durability", 1),
        dropdown("Speed", 2),
      ],
    },
    { name: "Lists", header: lists.map(([title]) => title), rows: listRows, widths: [14, 14, 22, 26] },
    ...extra,
  ]);
}
