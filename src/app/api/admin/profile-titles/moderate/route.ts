import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { moderateTitle } from "@/lib/data/title-moderation";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { moderateTitleSchema } from "@/lib/validation/title-moderation";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = {
  scope: "title-moderate",
  limit: 120,
  windowMs: 60 * 60_000,
  role: "moderator",
};

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, moderateTitleSchema, 1_024);
  if (!guarded.ok) return guarded.response;

  try {
    const { handle } = await moderateTitle(guarded.user.uid, guarded.body);
    if (handle) revalidatePath(`/u/${handle}`);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("title moderation failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
