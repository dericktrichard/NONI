import { NextResponse } from "next/server";
import { changeModerator } from "@/lib/data/team";
import { HttpError } from "@/lib/data/feats";
import { guardWrite } from "@/lib/security/guard";
import { teamSchema } from "@/lib/validation/team";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE = { scope: "admin-team", limit: 60, windowMs: 60 * 60_000, role: "admin" as const };

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, teamSchema, 1024);
  if (!guarded.ok) return guarded.response;

  try {
    await changeModerator(guarded.user.uid, guarded.body);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: NO_STORE });
    }
    console.error("team change failed", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500, headers: NO_STORE });
  }
}
