import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { loadSheetRows } from "@/lib/data/admin-export";
import { loadSheetIdols } from "@/lib/data/admin-idol-export";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { guardRequest } from "@/lib/security/guard";
import { buildCharacterWorkbook } from "@/lib/xlsx/character-sheet";
import { XLSX_TYPE } from "@/lib/xlsx/workbook";

export const runtime = "nodejs";

const RULE = {
  scope: "admin-export",
  limit: 10,
  windowMs: 60 * 60_000,
  role: "admin",
} as const;
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const checked = await guardRequest(request, RULE);
  if (!checked.ok) return checked.response;

  try {
    const db = adminDb();
    const [rows, idols] = await Promise.all([loadSheetRows(db), loadSheetIdols(db)]);
    const file = buildCharacterWorkbook(rows, idols);

    // The export holds every character's admin code, so each one is logged
    await db
      .collection(COL.modLog)
      .doc()
      .create({
        targetType: "character",
        action: "export",
        actorUid: checked.user.uid,
        count: rows.length,
        idols: idols.length,
        at: FieldValue.serverTimestamp(),
      })
      .catch((error) => console.error("export log failed", error));

    const day = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        ...NO_STORE,
        "Content-Type": XLSX_TYPE,
        "Content-Disposition": 'attachment; filename="noni-characters-' + day + '.xlsx"',
      },
    });
  } catch (error) {
    console.error("character export failed", error);
    return NextResponse.json(
      { error: "Could not build the file." },
      { status: 500, headers: NO_STORE },
    );
  }
}
