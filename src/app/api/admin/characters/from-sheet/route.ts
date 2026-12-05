import { NextResponse } from "next/server";
import { guardRequest } from "@/lib/security/guard";
import { importFromWorkbook } from "@/lib/xlsx/character-import";
import { XLSX_TYPE } from "@/lib/xlsx/workbook";

export const runtime = "nodejs";

const MAX_BYTES = 1_000_000;
const RULE = {
  scope: "admin-sheet",
  limit: 30,
  windowMs: 60 * 60_000,
  role: "admin",
} as const;

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Reads an Excel file and returns the JSON the character importer accepts. Writes nothing. */
export async function POST(request: Request) {
  const checked = await guardRequest(request, RULE);
  if (!checked.ok) return checked.response;

  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith(XLSX_TYPE) && !type.startsWith("application/octet-stream"))
    return reply({ error: "Use an Excel .xlsx file." }, 415);

  const declared = Number(request.headers.get("content-length"));
  if (!Number.isFinite(declared) || declared <= 0 || declared > MAX_BYTES)
    return reply({ error: "The Excel file must be under 1 MB." }, 413);

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length === 0 || body.length > MAX_BYTES)
    return reply({ error: "The Excel file must be under 1 MB." }, 413);

  const result = importFromWorkbook(body);
  if (!result.ok) return reply({ error: result.error }, 400);
  return reply({ text: result.text, count: result.count });
}
