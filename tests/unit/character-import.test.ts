import { describe, expect, it } from "vitest";
import { buildCharacterWorkbook, type SheetCharacter } from "@/lib/xlsx/character-sheet";
import { importFromWorkbook, sheetToImport } from "@/lib/xlsx/character-import";
import { writeWorkbook } from "@/lib/xlsx/workbook";

/** Made by openpyxl: a valid Characters sheet whose first Name cell is a formula */
const WITH_FORMULA = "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";

const HEAD = ["Name", "Verse", "Medium", "Attack potency", "Durability", "Speed"];
const good = ["Ada", "Testverse", "anime", "High 6-A", "9-C", "FTL"];

function parsed(rows: string[][]) {
  const result = sheetToImport(rows);
  if (!result.ok) throw new Error(result.error);
  return (JSON.parse(result.text) as { characters: Record<string, unknown>[] }).characters;
}

describe("sheetToImport", () => {
  it("turns required columns into an import row, labelled as unverified", () => {
    const [row] = parsed([HEAD, good]);
    expect(row).toEqual({
      name: "Ada",
      verse: "Testverse",
      media: "anime",
      attackPotency: "High 6-A",
      durability: "9-C",
      speed: "FTL",
      aliases: [],
      tags: [],
      hax: [],
      resistances: [],
      lead: { source: "spreadsheet import, unverified" },
    });
  });

  it("matches columns by name in any order, with optional columns and lists", () => {
    const head = ["Speed", "Name", "Aliases", "Hax", "Dimension", "Slug", "Entity", "Continuity", "Verse", "Medium", "Durability", "Attack potency", "Code", "Rank"];
    const row = ["FTL", "Ada", "A; B", "sealing:0; time-manipulation:High 6-A", "4", "Ada-Dc", "Ada", "DC", "V", "manga", "9-C", "10-B", "CA0001", "7"];
    const [out] = parsed([head, row]);
    expect(out).toEqual({
      name: "Ada",
      verse: "V",
      media: "manga",
      attackPotency: "10-B",
      durability: "9-C",
      speed: "FTL",
      aliases: ["A", "B"],
      tags: [],
      hax: [{ kind: "sealing", power: "0" }, { kind: "time-manipulation", power: "High 6-A" }],
      resistances: [],
      slug: "ada-dc",
      entity: "ada",
      continuity: "DC",
      dimension: 4,
      lead: { source: "spreadsheet import, unverified" },
    });
  });

  it("skips empty rows and ignores spaces around values", () => {
    const rows = parsed([HEAD, ["", "", "", "", "", ""], good.map((c) => " " + c + " "), []]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.name).toBe("Ada");
  });

  it("names the missing columns", () => {
    const result = sheetToImport([["Name", "Verse"], ["a", "b"]]);
    expect(result).toEqual({ ok: false, error: "Missing columns: Medium, Attack potency, Durability, Speed." });
  });

  it("points at the row and column of a bad value", () => {
    expect(sheetToImport([HEAD, good, ["", ...good.slice(1)]])).toEqual({ ok: false, error: "Row 3: Name is empty." });
    expect(sheetToImport([[...HEAD, "Hax"], [...good, "sealing"]])).toEqual({ ok: false, error: "Row 2: Hax must look like kind:power; kind:power." });
    expect(sheetToImport([[...HEAD, "Resistances"], [...good, "x:"]])).toEqual({ ok: false, error: "Row 2: Resistances must look like kind:power; kind:power." });
    expect(sheetToImport([[...HEAD, "Dimension"], [...good, "3.5"]])).toEqual({ ok: false, error: "Row 2: Dimension must be a whole number." });
  });

  it("refuses an empty sheet, a header with no rows, and too many rows", () => {
    expect(sheetToImport([])).toEqual({ ok: false, error: "The sheet is empty." });
    expect(sheetToImport([HEAD])).toEqual({ ok: false, error: "No characters found below the header row." });
    const many = Array.from({ length: 201 }, () => good);
    expect(sheetToImport([HEAD, ...many])).toEqual({ ok: false, error: "Up to 200 characters per file. Split the sheet." });
  });
});

describe("importFromWorkbook", () => {
  const character: SheetCharacter = {
    code: "CA0001", slug: "ada", name: "Ada", verse: "Testverse", media: "anime", entity: "", continuity: "",
    attackPotency: "High 6-A", durability: "9-C", speed: "FTL", dimension: 3, aliases: ["A"], tags: ["t"],
    hax: [{ kind: "sealing", power: "0" }], resistances: [], status: "published", rank: 1, imageCredit: "", hasImage: false,
  };

  it("reads back a file made by the exporter", () => {
    const result = importFromWorkbook(buildCharacterWorkbook([character]));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [row] = (JSON.parse(result.text) as { characters: Record<string, unknown>[] }).characters;
    expect(row!.name).toBe("Ada");
    expect(row!.dimension).toBe(3);
    expect(row!.hax).toEqual([{ kind: "sealing", power: "0" }]);
    expect(row!.slug).toBe("ada");
    expect(row!.entity).toBeUndefined();
  });

  it("uses the first sheet when there is no Characters sheet", () => {
    const file = writeWorkbook([{ name: "Sheet1", header: HEAD, rows: [good] }]);
    expect(importFromWorkbook(file).ok).toBe(true);
  });

  it("refuses a sheet with formulas", () => {
    expect(importFromWorkbook(Buffer.from(WITH_FORMULA, "base64"))).toEqual({
      ok: false,
      error: "The sheet has formulas. Replace them with plain values.",
    });
  });

  it("refuses files that are not spreadsheets", () => {
    const result = importFromWorkbook(Buffer.from("this is not an excel file at all"));
    expect(result.ok).toBe(false);
  });
});
