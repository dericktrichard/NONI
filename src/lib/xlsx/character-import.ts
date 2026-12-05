import { IMPORT } from "@/lib/import/rows";
import { decodeAbilities, decodeList } from "./character-sheet";
import { WorkbookError, readWorkbook, type SheetData } from "./workbook";
import { ZipError } from "./zip";

export type SheetImport = { ok: true; text: string; count: number } | { ok: false; error: string };

const fail = (error: string): SheetImport => ({ ok: false, error });

/** The columns every row needs. Others are optional, and Code, Status, Rank, Image credit and Has image are ignored. */
const REQUIRED = ["Name", "Verse", "Medium", "Attack potency", "Durability", "Speed"] as const;
const SOURCE = "spreadsheet import, unverified";

/**
 * Turns the rows of the Characters sheet into the JSON the character importer already accepts.
 * Columns are matched by header name, so they can be reordered. Nothing is written here.
 */
export function sheetToImport(rows: readonly (readonly string[])[]): SheetImport {
  const head = rows[0];
  if (!head) return fail("The sheet is empty.");

  const column = new Map<string, number>();
  head.forEach((cell, index) => {
    const key = cell.trim().toLowerCase();
    if (key !== "" && !column.has(key)) column.set(key, index);
  });
  const missing = REQUIRED.filter((name) => !column.has(name.toLowerCase()));
  if (missing.length > 0) return fail("Missing columns: " + missing.join(", ") + ".");

  const characters: Record<string, unknown>[] = [];
  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r] ?? [];
    if (row.every((cell) => cell.trim() === "")) continue;

    const at = "Row " + (r + 1) + ": ";
    const get = (name: string) => (row[column.get(name.toLowerCase()) ?? -1] ?? "").trim();

    for (const name of REQUIRED) {
      if (get(name) === "") return fail(at + name + " is empty.");
    }
    const hax = decodeAbilities(get("Hax"));
    if (!hax) return fail(at + "Hax must look like kind:power; kind:power.");
    const resistances = decodeAbilities(get("Resistances"));
    if (!resistances) return fail(at + "Resistances must look like kind:power; kind:power.");

    const dimension = get("Dimension");
    if (dimension !== "" && !/^\d{1,2}$/.test(dimension))
      return fail(at + "Dimension must be a whole number.");

    const slug = get("Slug").toLowerCase();
    const entity = get("Entity").toLowerCase();
    const continuity = get("Continuity");

    characters.push({
      name: get("Name"),
      verse: get("Verse"),
      media: get("Medium"),
      attackPotency: get("Attack potency"),
      durability: get("Durability"),
      speed: get("Speed"),
      aliases: decodeList(get("Aliases")),
      tags: decodeList(get("Tags")),
      hax,
      resistances,
      ...(slug !== "" && { slug }),
      ...(entity !== "" && { entity }),
      ...(continuity !== "" && { continuity }),
      ...(dimension !== "" && { dimension: Number(dimension) }),
      lead: { source: SOURCE },
    });
  }

  if (characters.length === 0) return fail("No characters found below the header row.");
  if (characters.length > IMPORT.maxRows)
    return fail("Up to " + IMPORT.maxRows + " characters per file. Split the sheet.");

  const text = JSON.stringify({ characters });
  if (text.length > IMPORT.maxBytes) return fail("The file is too large.");
  return { ok: true, text, count: characters.length };
}

/** The sheet called Characters, or the first one */
function pick(sheets: readonly SheetData[]): SheetData {
  return sheets.find((sheet) => sheet.name.toLowerCase() === "characters") ?? sheets[0]!;
}

export function importFromWorkbook(file: Buffer): SheetImport {
  let sheet: SheetData;
  try {
    sheet = pick(readWorkbook(file));
  } catch (error) {
    if (error instanceof ZipError || error instanceof WorkbookError) return fail(error.message);
    return fail("Could not read that file.");
  }
  if (sheet.formulas > 0) return fail("The sheet has formulas. Replace them with plain values.");
  return sheetToImport(sheet.rows);
}
