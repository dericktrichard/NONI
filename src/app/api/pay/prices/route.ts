import { NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/validation/jitless";
import { payConfig } from "@/lib/pay/config";
import { priceList } from "@/lib/pay/prices";
import { guardWrite, type Rule } from "@/lib/security/guard";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const RULE: Rule = { scope: "pay-prices", limit: 60, windowMs: 60 * 60_000 };
const schema = z.object({}).strict();

export async function POST(request: Request) {
  const guarded = await guardWrite(request, RULE, schema, 64);
  if (!guarded.ok) return guarded.response;

  return NextResponse.json(
    {
      enabled: payConfig() !== null,
      items: priceList(request.headers.get("x-vercel-ip-country")),
    },
    { headers: NO_STORE },
  );
}
