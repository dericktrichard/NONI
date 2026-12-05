import { readZip, writeZip } from "./zip";

/** Reads and writes plain spreadsheets: text and number cells, a bold header, dropdowns. No formulas, no macros. */
export class WorkbookError extends Error {}

export type Cell = string | number | null;

export interface SheetInput {
  name: string;
  header: readonly string[];
  rows: readonly (readonly Cell[])[];
  widths?: readonly number[];
  /** Dropdowns: a range such as "E2:E5000" that must hold a value from a list range such as "Lists!$A$2:$A$9" */
  validations?: readonly { range: string; list: string }[];
}

export interface SheetData {
  name: string;
  /** Row n is at index n - 1. Missing rows are empty arrays. */
  rows: string[][];
  /** How many formula cells the sheet has. Callers should refuse files with any. */
  formulas: number;
}

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const WORKBOOK_LIMITS = { rows: 5000, columns: 64, sheets: 10 } as const;

const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
/** XML cannot hold most control characters, so they are dropped */
function clean(text: string): string {
  let out = "";
  for (const char of text) {
    const code = char.codePointAt(0)!;
    const control = code < 32 && code !== 9 && code !== 10 && code !== 13;
    if (!control && code !== 0xfffe && code !== 0xffff) out += char;
  }
  return out;
}

const escapeXml = (text: string) =>
  clean(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 0 gives "A", 25 gives "Z", 26 gives "AA" */
export function columnLetters(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    out = String.fromCharCode(65 + ((n - 1) % 26)) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function columnIndex(letters: string): number {
  let n = 0;
  for (const letter of letters) n = n * 26 + (letter.charCodeAt(0) - 64);
  return n - 1;
}

function cellXml(ref: string, value: Cell, style: boolean): string {
  const s = style ? ' s="1"' : "";
  if (value === null || value === "") return "";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "";
    return '<c r="' + ref + '"' + s + "><v>" + value + "</v></c>";
  }
  return (
    '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + escapeXml(value) + "</t></is></c>"
  );
}

function sheetXml(sheet: SheetInput): string {
  const width = sheet.header.length;
  const lines = [sheet.header, ...sheet.rows];
  const data = lines
    .map((cells, r) => {
      const out = cells
        .slice(0, width)
        .map((value, c) => cellXml(columnLetters(c) + (r + 1), value, r === 0))
        .join("");
      return '<row r="' + (r + 1) + '">' + out + "</row>";
    })
    .join("");

  const cols = (sheet.widths ?? [])
    .map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>')
    .join("");
  const last = columnLetters(Math.max(width - 1, 0)) + lines.length;
  const checks = (sheet.validations ?? [])
    .map(
      (v) =>
        '<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Not allowed" error="Pick a value from the list." sqref="' +
        escapeXml(v.range) +
        '"><formula1>' +
        escapeXml(v.list) +
        "</formula1></dataValidation>",
    )
    .join("");

  return (
    XML +
    '<worksheet xmlns="' + NS + '">' +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    (cols ? "<cols>" + cols + "</cols>" : "") +
    "<sheetData>" + data + "</sheetData>" +
    '<autoFilter ref="A1:' + last + '"/>' +
    (checks ? '<dataValidations count="' + (sheet.validations?.length ?? 0) + '">' + checks + "</dataValidations>" : "") +
    "</worksheet>"
  );
}

const STYLES =
  XML +
  '<styleSheet xmlns="' + NS + '">' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  "</styleSheet>";

const SHEET_NAME_BAD = /[:\\/?*[\]]/;

export function writeWorkbook(sheets: readonly SheetInput[]): Buffer {
  if (sheets.length === 0 || sheets.length > WORKBOOK_LIMITS.sheets)
    throw new WorkbookError("A workbook needs between 1 and 10 sheets.");
  for (const { name } of sheets) {
    if (name.length < 1 || name.length > 31 || SHEET_NAME_BAD.test(name))
      throw new WorkbookError("Invalid sheet name: " + name);
  }

  const types =
    XML +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sheets
      .map(
        (_, i) =>
          '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
      )
      .join("") +
    "</Types>";

  const rels =
    XML +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
    REL_NS + '/officeDocument" Target="xl/workbook.xml"/></Relationships>';

  const workbook =
    XML +
    '<workbook xmlns="' + NS + '" xmlns:r="' + REL_NS + '"><sheets>' +
    sheets
      .map((s, i) => '<sheet name="' + escapeXml(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>')
      .join("") +
    "</sheets></workbook>";

  const workbookRels =
    XML +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    sheets
      .map(
        (_, i) =>
          '<Relationship Id="rId' + (i + 1) + '" Type="' + REL_NS + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>',
      )
      .join("") +
    '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + REL_NS + '/styles" Target="styles.xml"/></Relationships>';

  const text = (name: string, content: string) => ({ name, data: Buffer.from(content, "utf8") });
  return writeZip([
    text("[Content_Types].xml", types),
    text("_rels/.rels", rels),
    text("xl/workbook.xml", workbook),
    text("xl/_rels/workbook.xml.rels", workbookRels),
    text("xl/styles.xml", STYLES),
    ...sheets.map((sheet, i) => text("xl/worksheets/sheet" + (i + 1) + ".xml", sheetXml(sheet))),
  ]);
}

/* ---------------------------------- reading ---------------------------------- */

function decodeXml(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => safeChar(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => safeChar(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));
}

function safeChar(code: number): string {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
}

function attr(source: string, name: string): string | null {
  const match = new RegExp("(?:^|\\s)" + name + '="([^"]*)"').exec(source);
  return match ? decodeXml(match[1]!) : null;
}

/** All the text of an element, joining rich text runs and skipping phonetic hints */
function textOf(xml: string): string {
  const plain = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
  let out = "";
  for (const match of plain.matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g)) out += match[1] ?? "";
  return decodeXml(out);
}

function sharedStrings(xml: string | undefined): string[] {
  if (!xml) return [];
  return [...xml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map((m) => textOf(m[1] ?? ""));
}

function target(path: string): string {
  return path.startsWith("/") ? path.slice(1) : "xl/" + path;
}

export function readWorkbook(file: Buffer): SheetData[] {
  const parts = readZip(file, (name) => (name.startsWith("xl/") && name.endsWith(".xml")) || name.endsWith(".rels"));
  const get = (name: string) => parts.get(name)?.toString("utf8");

  const book = get("xl/workbook.xml");
  const rels = get("xl/_rels/workbook.xml.rels");
  if (!book || !rels) throw new WorkbookError("This is not a spreadsheet file.");

  const targets = new Map<string, string>();
  for (const tag of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = attr(tag[0], "Id");
    const to = attr(tag[0], "Target");
    if (id && to) targets.set(id, target(to));
  }

  const strings = sharedStrings(get("xl/sharedStrings.xml"));
  const sheets: SheetData[] = [];

  for (const tag of book.matchAll(/<sheet\b[^>]*>/g)) {
    const name = attr(tag[0], "name");
    const id = attr(tag[0], "r:id");
    const xml = id ? get(targets.get(id) ?? "") : undefined;
    if (name === null || xml === undefined) continue;
    if (sheets.length >= WORKBOOK_LIMITS.sheets) throw new WorkbookError("Too many sheets.");
    sheets.push(readSheet(name, xml, strings));
  }
  if (sheets.length === 0) throw new WorkbookError("The file has no sheets.");
  return sheets;
}

function readSheet(name: string, xml: string, strings: readonly string[]): SheetData {
  const rows: string[][] = [];
  let formulas = 0;

  for (const row of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const number = Number(attr(row[1]!, "r") ?? rows.length + 1);
    if (!Number.isInteger(number) || number < 1 || number > WORKBOOK_LIMITS.rows)
      throw new WorkbookError("The sheet " + name + " has more than " + WORKBOOK_LIMITS.rows + " rows.");
    const cells: string[] = (rows[number - 1] ??= []);

    for (const cell of (row[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /^([A-Z]+)\d+$/.exec(attr(cell[1]!, "r") ?? "");
      if (!ref) continue;
      const column = columnIndex(ref[1]!);
      if (column >= WORKBOOK_LIMITS.columns) continue;

      const inner = cell[2] ?? "";
      if (/<f\b/.test(inner)) formulas += 1;
      const type = attr(cell[1]!, "t");
      const raw = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner)?.[1];

      let value = "";
      if (type === "inlineStr") value = textOf(/<is\b[^>]*>([\s\S]*?)<\/is>/.exec(inner)?.[1] ?? "");
      else if (type === "s") value = strings[Number(raw)] ?? "";
      else if (type === "b") value = raw === "1" ? "TRUE" : "FALSE";
      else if (type === "e") value = "";
      else if (raw !== undefined) value = decodeXml(raw);

      while (cells.length < column) cells.push("");
      cells[column] = value;
    }
  }
  for (let i = 0; i < rows.length; i += 1) rows[i] ??= [];
  return { name, rows, formulas };
}
