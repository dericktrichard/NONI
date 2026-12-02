import { NextResponse } from "next/server";
import { getBankPage } from "@/lib/data/banks";
import { getFanPage } from "@/lib/data/fan-groups";
import { getBoard } from "@/lib/data/standing";
import { isEmptyStrip, type StripData } from "@/lib/home/strip";
import { getClientIp } from "@/lib/security/client-ip";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";

export const runtime = "nodejs";

const byIp = createMemoryLimiter(30, 60_000);
/** One shared copy for three minutes, so reads stay the same however many people visit */
const SHARED = {
  "Cache-Control": "public, max-age=0, s-maxage=180, stale-while-revalidate=300",
};
/** An empty strip may be a failed lookup, so it is kept only briefly */
const SHORT = { "Cache-Control": "public, max-age=0, s-maxage=20" };
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const gate = byIp(getClientIp(request));
  if (!gate.allowed)
    return NextResponse.json(
      { error: "Too many requests." },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(gate.retryAfterSeconds) },
      },
    );

  /** No parameters are used, so a changed address cannot be used to skip the shared copy */
  if (new URL(request.url).search !== "")
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400, headers: NO_STORE },
    );

  try {
    const [glaze, champions, fans, banks] = await Promise.all([
      getBoard("glaze", 3),
      getBoard("champions", 3),
      getFanPage(0, 1),
      getBankPage("all", 0, 3),
    ]);
    const data: StripData = {
      glaze,
      champions,
      fan: fans.items[0] ?? null,
      banks: banks.items,
    };
    return NextResponse.json(data, { headers: isEmptyStrip(data) ? SHORT : SHARED });
  } catch (error) {
    console.error("home strip failed", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500, headers: NO_STORE },
    );
  }
}
