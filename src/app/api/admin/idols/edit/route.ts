import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { updateIdol } from "@/lib/data/idol-edit";
import { guardWrite } from "@/lib/security/guard";
import { idolEditSchema } from "@/lib/validation/idol-edit";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE = {
  scope: "admin-idol-edit",
  limit: 200,
  windowMs: 60 * 60_000,
  role: "admin" as const,
};

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, idolEditSchema, 4096);
  if (!guarded.ok) return guarded.response;

  try {
    await updateIdol(guarded.body, guarded.user.uid);
    revalidatePath("/idols");
    revalidatePath(`/idols/${guarded.body.slug}`);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: NO_STORE });
    }
    console.error("idol edit failed", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500, headers: NO_STORE });
  }
}
