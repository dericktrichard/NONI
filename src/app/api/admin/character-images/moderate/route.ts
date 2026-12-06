import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { moderateCharacterImage } from "@/lib/data/character-image-reports";
import { HttpError } from "@/lib/data/feats";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { moderateCharacterImageSchema } from "@/lib/validation/character-image";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = {
  scope: "character-image-moderate",
  limit: 120,
  windowMs: 60 * 60_000,
  role: "moderator",
};

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, moderateCharacterImageSchema, 1_024);
  if (!guarded.ok) return guarded.response;

  try {
    await moderateCharacterImage(guarded.user.uid, guarded.body);
    revalidatePath(`/characters/${guarded.body.slug}`);
    revalidatePath("/");
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("character image moderation failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
