import { NextResponse } from "next/server";
import { idolTerm } from "@/lib/belief/search";
import { searchIdols } from "@/lib/data/idol-search";
import { getClientIp } from "@/lib/security/client-ip";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const byIp = createMemoryLimiter(40, 60_000);

export async function GET(request: Request) {
  const limited = byIp(getClientIp(request));
  if (!limited.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      {
        status: 429,
        headers: { ...NO_STORE, "Retry-After": String(limited.retryAfterSeconds) },
      },
    );
  }

  const term = idolTerm(new URL(request.url).searchParams.get("q") ?? "");
  if (!term) return NextResponse.json({ idols: [] }, { headers: NO_STORE });

  try {
    return NextResponse.json({ idols: await searchIdols(term) }, { headers: NO_STORE });
  } catch (error) {
    console.error("idol search failed", error);
    return NextResponse.json({ error: "Could not search idols." }, { status: 500, headers: NO_STORE });
  }
}
