import { NextResponse } from "next/server";
import { favouriteOwner, listFavouritesAfter } from "@/lib/data/favourites";
import { parseAfter } from "@/lib/favourites/page";
import { checkHandle, normalizeHandle } from "@/lib/profile/handle";
import { canViewProfile } from "@/lib/profile/visibility";
import { getClientIp } from "@/lib/security/client-ip";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";
import { roleOf } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const byIp = createMemoryLimiter(60, 60_000);

const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });

/** More of a profile's favourites. Public profiles are open to everyone, private ones only to the owner and staff. */
export async function GET(request: Request) {
  const ip = byIp(getClientIp(request));
  if (!ip.allowed)
    return reply({ error: "Too many requests." }, 429, {
      "Retry-After": String(ip.retryAfterSeconds),
    });

  const params = new URL(request.url).searchParams;
  const handle = normalizeHandle(params.get("handle") ?? "");
  const after = parseAfter(params.get("after"));
  if (checkHandle(handle) !== null || after === undefined)
    return reply({ error: "Invalid request." }, 400);

  try {
    const owner = await favouriteOwner(handle);
    if (!owner) return reply({ error: "Not found." }, 404);

    if (owner.hidden) {
      const viewer = await getSessionUser();
      const allowed =
        viewer !== null &&
        canViewProfile(true, viewer.uid === owner.uid, roleOf(viewer) !== "user");
      if (!allowed) return reply({ error: "Not found." }, 404);
    }

    return reply(await listFavouritesAfter(owner.uid, after));
  } catch (error) {
    console.error("favourites page failed", error);
    return reply({ error: "Something went wrong." }, 500);
  }
}
