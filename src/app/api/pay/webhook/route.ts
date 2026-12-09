import { NextResponse } from "next/server";
import { reverseOrder, settlePaid } from "@/lib/data/orders";
import { payConfig } from "@/lib/pay/config";
import { parseEvent } from "@/lib/pay/events";
import { verifySignature } from "@/lib/pay/signature";

export const runtime = "nodejs";

const MAX_BYTES = 64 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Paystack calls this after a payment, a refund or a chargeback. There is no session here: the
 * signature on the raw body is the only proof. Answering 500 makes Paystack try again later, which
 * is safe because every grant is idempotent.
 */
export async function POST(request: Request) {
  const config = payConfig();
  if (!config)
    return NextResponse.json({ error: "Payments are off." }, { status: 503, headers: NO_STORE });

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES)
    return NextResponse.json({ error: "Too large." }, { status: 413, headers: NO_STORE });

  const raw = await request.text();
  if (raw.length > MAX_BYTES)
    return NextResponse.json({ error: "Too large." }, { status: 413, headers: NO_STORE });
  if (!verifySignature(raw, request.headers.get("x-paystack-signature"), config.secret))
    return NextResponse.json({ error: "Forbidden." }, { status: 401, headers: NO_STORE });

  const event = parseEvent(raw);
  if (!event) return NextResponse.json({ ok: true }, { headers: NO_STORE });

  try {
    if (event.kind === "paid") await settlePaid(event.references, config);
    else await reverseOrder(event.references, event.kind);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("payment webhook failed", error);
    return NextResponse.json({ error: "Try again." }, { status: 500, headers: NO_STORE });
  }
}
