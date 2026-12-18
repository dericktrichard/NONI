import { NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/validation/jitless";
import { HttpError } from "@/lib/data/feats";
import { confirmOrder } from "@/lib/data/orders";
import { isReference } from "@/lib/pay/reference";
import { guardWrite, type Rule } from "@/lib/security/guard";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "pay-confirm", limit: 40, windowMs: 60 * 60_000 };
const schema = z
  .object({ reference: z.string().max(64).refine(isReference) })
  .strict();

/** The buyer is back from checkout: settle their own order now instead of waiting for the webhook */
export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, schema, 256);
  if (!guarded.ok) return guarded.response;

  try {
    const status = await confirmOrder(guarded.user.uid, guarded.body.reference);
    return NextResponse.json({ status }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("payment confirm failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
