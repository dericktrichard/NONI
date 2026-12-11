import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { editArgument } from "@/lib/data/own-argument";
import { guardWrite } from "@/lib/security/guard";
import { argumentEditSchema } from "@/lib/validation/argument";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE = { scope: "argument-edit", limit: 20, windowMs: 60 * 60_000 };

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, argumentEditSchema, 8_192);
  if (!guarded.ok) return guarded.response;
  const { body, user } = guarded;

  try {
    await editArgument(user.uid, body);
    revalidatePath(`/matchups/${body.a}/${body.b}`);
    revalidatePath(`/matchups/${body.b}/${body.a}`);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("argument edit failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
