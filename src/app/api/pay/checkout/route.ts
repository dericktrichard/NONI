import { NextResponse } from "next/server";
import { HttpError } from "@/lib/data/feats";
import { startCheckout } from "@/lib/data/orders";
import { guardWrite, type Rule } from "@/lib/security/guard";
import { checkoutSchema } from "@/lib/validation/pay";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "pay-checkout", limit: 10, windowMs: 60 * 60_000 };

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, checkoutSchema, 256);
  if (!guarded.ok) return guarded.response;

  try {
    const url = await startCheckout(
      guarded.user.uid,
      guarded.body.product,
      request.headers.get("x-vercel-ip-country"),
    );
    return NextResponse.json({ url }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: NO_STORE },
      );
    }
    console.error("checkout failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
