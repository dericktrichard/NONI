import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { removeDevice, saveDevice } from "@/lib/data/push";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { pushSchema } from "@/lib/validation/push";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "push", limit: 20, windowMs: 60 * 60_000 };

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, pushSchema, 1024);
  if (!guarded.ok) return guarded.response;

  try {
    const { uid } = guarded.user;
    const body = guarded.body;
    if (body.op === "subscribe")
      await saveDevice(uid, { endpoint: body.endpoint, ...body.keys });
    else await removeDevice(uid, body.endpoint);
    return reply({ ok: true });
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    console.error("push failed", error);
    return reply({ error: "Something went wrong." }, 500);
  }
}
