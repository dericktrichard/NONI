import { NextResponse } from "next/server";
import { sweepPending } from "@/lib/data/orders";
import { payConfig } from "@/lib/pay/config";
import { isCronRequest } from "@/lib/security/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

/** Daily backstop for payments: settles paid orders whose announcement or return page was missed. Safe to repeat. */
export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: NO_STORE });
  }

  const config = payConfig();
  if (!config) return NextResponse.json({ skipped: true }, { headers: NO_STORE });

  try {
    return NextResponse.json(await sweepPending(config), { headers: NO_STORE });
  } catch (error) {
    console.error("order check failed", error);
    return NextResponse.json({ error: "Check failed." }, { status: 500, headers: NO_STORE });
  }
}
