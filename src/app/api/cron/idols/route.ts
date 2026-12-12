import { NextResponse } from "next/server";
import { rerankIdols } from "@/lib/data/idols";
import { isCronRequest } from "@/lib/security/cron";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Daily recount of the idol ranking, so favourites move it without a button press. Safe to repeat. */
export async function GET(request: Request) {
  if (!isCronRequest(request)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: NO_STORE });
  }

  try {
    return NextResponse.json(await rerankIdols(), { headers: NO_STORE });
  } catch (error) {
    console.error("idol recount failed", error);
    return NextResponse.json({ error: "Recount failed." }, { status: 500, headers: NO_STORE });
  }
}
