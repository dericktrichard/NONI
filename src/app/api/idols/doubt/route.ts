import { NextResponse } from "next/server";
import { DOUBT } from "@/lib/belief/doubt";
import { HttpError } from "@/lib/data/feats";
import { readIdolDoubt, setIdolDoubt } from "@/lib/data/idol-doubts";
import { SLUG_RE } from "@/lib/firebase/paths";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { getSessionUser } from "@/lib/security/session";
import { favouriteSchema } from "@/lib/validation/favourite";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "idol-doubt", limit: DOUBT.daily, windowMs: 24 * 60 * 60_000 };

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: NO_STORE });

function failure(error: unknown) {
  if (error instanceof HttpError) return reply({ error: error.message }, error.status);
  console.error("idol doubt failed", error);
  return reply({ error: "Something went wrong." }, 500);
}

/** Same body shape as favourites: `characterId` holds the idol slug and `value` is on or off */
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("characterId") ?? "";
  if (slug.length > 80 || !SLUG_RE.test(slug)) return reply({ error: "Invalid request." }, 400);

  const viewer = await getSessionUser();
  if (!viewer) return reply({ error: "Sign in required." }, 401);

  try {
    return reply(await readIdolDoubt(viewer.uid, slug));
  } catch (error) {
    return failure(error);
  }
}

export async function PUT(request: Request) {
  const guarded = await guardWrite(request, RULE, favouriteSchema, 512);
  if (!guarded.ok) return guarded.response;
  const { characterId: slug, value } = guarded.body;
  if (slug.length > 80 || !SLUG_RE.test(slug)) return reply({ error: "Invalid request." }, 400);

  try {
    return reply(await setIdolDoubt(guarded.user.uid, slug, value));
  } catch (error) {
    return failure(error);
  }
}
