import { NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/validation/jitless";
import { listOrders } from "@/lib/data/order-history";
import { guardWrite, type Rule } from "@/lib/security/guard";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "pay-orders", limit: 30, windowMs: 60 * 60_000 };
const schema = z.object({}).strict();

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, schema, 64);
  if (!guarded.ok) return guarded.response;

  try {
    return NextResponse.json(
      { items: await listOrders(guarded.user.uid) },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error("order history failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
