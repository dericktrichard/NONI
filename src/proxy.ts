import { NextResponse, type NextRequest } from "next/server";
import { getClientIp } from "@/lib/security/client-ip";
import { validMatchupPath } from "@/lib/security/matchup-gate";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";

/**
 * Every new pair of characters is a page that costs database reads, so a loop over random pairs could run up the bill.
 * This refuses impossible addresses and slows one address down. It is a first layer: the memory is per instance,
 * so the shared limit belongs in Vercel's firewall.
 */
const byIp = createMemoryLimiter(120, 60_000);
const NO_STORE = { "Cache-Control": "no-store" };

export function proxy(request: NextRequest) {
  if (!validMatchupPath(request.nextUrl.pathname))
    return new NextResponse("Not found", { status: 404, headers: NO_STORE });

  const gate = byIp(getClientIp(request));
  if (!gate.allowed)
    return new NextResponse("Too many requests.", {
      status: 429,
      headers: { ...NO_STORE, "Retry-After": String(gate.retryAfterSeconds) },
    });

  return NextResponse.next();
}

export const config = { matcher: "/matchups/:a/:b" };
