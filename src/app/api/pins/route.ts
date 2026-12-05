import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { savePins } from "@/lib/data/pins";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { pinsSchema } from "@/lib/validation/pins";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "pins-save", limit: 60, windowMs: 60 * 60_000 };

export async function PUT(request: Request) {
  const guarded = await guardWrite(request, RULE, pinsSchema, 512);
  if (!guarded.ok) return guarded.response;

  try {
    await savePins(guarded.user.uid, guarded.body.rails);
    return NextResponse.json({ rails: guarded.body.rails }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("pins save failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
