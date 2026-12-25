import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { buyMusicSlot, getMusicSlots } from "@/lib/data/music-slots";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { musicSchema } from "@/lib/validation/music";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "music", limit: 60, windowMs: 60 * 60_000 };

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, musicSchema, 128);
  if (!guarded.ok) return guarded.response;

  try {
    const { uid } = guarded.user;
    const body = guarded.body;
    return reply(
      body.op === "buy" ? await buyMusicSlot(uid, body.slot) : await getMusicSlots(uid),
    );
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    console.error("music failed", error);
    return reply({ error: "Something went wrong." }, 500);
  }
}
