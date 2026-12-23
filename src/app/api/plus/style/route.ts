import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { getPlusStyle, setAccent, setMark } from "@/lib/data/plus-style";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { plusStyleSchema } from "@/lib/validation/plus-style";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "plus-style", limit: 60, windowMs: 60 * 60_000 };

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, plusStyleSchema, 256);
  if (!guarded.ok) return guarded.response;

  try {
    const { uid } = guarded.user;
    const body = guarded.body;
    switch (body.op) {
      case "accent":
        return reply(await setAccent(uid, body.id));
      case "mark":
        return reply(await setMark(uid, body.on));
      default:
        return reply(await getPlusStyle(uid));
    }
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    console.error("plus style failed", error);
    return reply({ error: "Something went wrong." }, 500);
  }
}
