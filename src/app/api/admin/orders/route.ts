import { NextResponse } from "next/server";
import { reverseByAdmin, unflagByAdmin } from "@/lib/data/admin-orders";
import { HttpError } from "@/lib/data/feats";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { adminOrderSchema } from "@/lib/validation/admin-orders";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "admin-orders", limit: 60, windowMs: 60 * 60_000, role: "admin" };

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, adminOrderSchema, 512);
  if (!guarded.ok) return guarded.response;

  try {
    const { uid } = guarded.user;
    const body = guarded.body;
    if (body.op === "reverse") await reverseByAdmin(uid, body.reference, body.kind);
    else await unflagByAdmin(uid, body.reference);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("admin order action failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
