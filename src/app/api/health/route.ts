import { NextResponse } from "next/server";
import { memoAsync } from "@/lib/cache/memo";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { getClientIp } from "@/lib/security/client-ip";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";

export const runtime = "nodejs";

const byIp = createMemoryLimiter(30, 60_000);
const NO_STORE = { "Cache-Control": "no-store" };

/** One small read, kept for a minute, so a monitor checking often costs almost nothing */
const databaseUp = memoAsync(60_000, async () => {
  try {
    await adminDb().collection(COL.settings).doc("health").get();
    return true;
  } catch (error) {
    console.error("health check failed", error);
    return false;
  }
});

/** For an uptime monitor. It says up or down and nothing else about the system. */
export async function GET(request: Request) {
  const gate = byIp(getClientIp(request));
  if (!gate.allowed)
    return NextResponse.json(
      { status: "busy" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(gate.retryAfterSeconds) } },
    );

  const up = await databaseUp();
  return NextResponse.json(
    { status: up ? "ok" : "down" },
    { status: up ? 200 : 503, headers: NO_STORE },
  );
}
