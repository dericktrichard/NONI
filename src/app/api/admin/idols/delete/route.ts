import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { deleteIdol } from "@/lib/data/idol-edit";
import { guardWrite } from "@/lib/security/guard";
import { idolDeleteSchema } from "@/lib/validation/idol-delete";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE = { scope: "admin-idol-delete", limit: 30, windowMs: 60 * 60_000, role: "admin" } as const;

/** Removes one idol, its photo and its place in the ranking */
export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, idolDeleteSchema, 512);
  if (!guarded.ok) return guarded.response;
  const { slug } = guarded.body;

  try {
    await deleteIdol(slug, guarded.user.uid);
    revalidatePath("/idols");
    revalidatePath(`/idols/${slug}`);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: NO_STORE });
    }
    console.error("idol delete failed", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500, headers: NO_STORE });
  }
}
