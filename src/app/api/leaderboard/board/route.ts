import { NextResponse } from "next/server";
import { getBoard } from "@/lib/data/standing";
import { getClientIp } from "@/lib/security/client-ip";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";
import { parseBoardKey } from "@/lib/standing/board-key";

export const runtime = "nodejs";

const byIp = createMemoryLimiter(30, 60_000);
const SHARED = {
  "Cache-Control": "public, max-age=0, s-maxage=180, stale-while-revalidate=300",
};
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

  const key = parseBoardKey(new URL(request.url).searchParams);
  if (!key)
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400, headers: NO_STORE },
    );

  try {
    const rows = await getBoard(key);
    return NextResponse.json(rows, { headers: rows.length > 0 ? SHARED : SHORT });
  } catch (error) {
    console.error("board failed", error);
    return NextResponse.json({ error: "Unavailable." }, { status: 500, headers: NO_STORE });
  }
}
