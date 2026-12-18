import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/validation/jitless";
import { publishIdolDrafts, rerankIdols } from "@/lib/data/idols";
import { guardWrite } from "@/lib/security/guard";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE = {
  scope: "admin-idol-publish",
  limit: 30,
  windowMs: 60 * 60_000,
  role: "admin" as const,
};
const schema = z.object({ action: z.enum(["publish-all", "rerank"]) }).strict();

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, schema, 256);
  if (!guarded.ok) return guarded.response;
  const { body, user } = guarded;

  try {
    const result =
      body.action === "publish-all"
        ? { published: await publishIdolDrafts(user.uid) }
        : await rerankIdols();
    revalidatePath("/");
    revalidatePath("/idols");
    revalidatePath("/idols/[slug]", "page");
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    console.error("idol publish failed", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500, headers: NO_STORE });
  }
}
