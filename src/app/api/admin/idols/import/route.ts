import { NextResponse } from "next/server";
import { commitIdolImport, reviewIdolImport } from "@/lib/data/admin-idols";
import { HttpError } from "@/lib/data/feats";
import { guardWrite } from "@/lib/security/guard";
import { idolImportRequestSchema, IDOL_IMPORT } from "@/lib/validation/idol";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE = {
  scope: "admin-idol-import",
  limit: 30,
  windowMs: 60 * 60_000,
  role: "admin" as const,
};

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, idolImportRequestSchema, IDOL_IMPORT.maxBytes + 1_000);
  if (!guarded.ok) return guarded.response;
  const { body, user } = guarded;

  try {
    if (body.op === "preview") {
      const { items } = await reviewIdolImport(body.text);
      return NextResponse.json({ items }, { headers: NO_STORE });
    }
    return NextResponse.json(await commitIdolImport(user.uid, body.text), { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: NO_STORE });
    }
    console.error("idol import failed", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500, headers: NO_STORE });
  }
}
