import { NextResponse } from "next/server";
import { reportCharacterImage } from "@/lib/data/character-image-reports";
import { HttpError } from "@/lib/data/feats";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { reportCharacterImageSchema } from "@/lib/validation/character-image";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "character-image-report", limit: 20, windowMs: 60 * 60_000 };

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, reportCharacterImageSchema, 1_024);
  if (!guarded.ok) return guarded.response;

  try {
    await reportCharacterImage(guarded.user.uid, guarded.body);
    return NextResponse.json({ ok: true }, { status: 201, headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("character image report failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
