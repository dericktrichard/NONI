import { NextResponse } from "next/server";
import { saveCosts } from "@/lib/data/admin-costs";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { costsSchema } from "@/lib/validation/costs";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "admin-costs", limit: 30, windowMs: 60 * 60_000, role: "admin" };

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, costsSchema, 512);
  if (!guarded.ok) return guarded.response;

  try {
    await saveCosts(guarded.user.uid, guarded.body);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("costs save failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
