import { NextResponse } from "next/server";
import { hasSubcategories, isMediaType } from "@/config/media";
import { fetchSubcategories } from "@/lib/data/subcategories";
import { getClientIp } from "@/lib/security/client-ip";
import { createMemoryLimiter } from "@/lib/security/rate-limit-core";

export const runtime = "nodejs";

const limiter = createMemoryLimiter(60, 60_000);
const CACHE = "public, s-maxage=600, stale-while-revalidate=1200";

const reply = (body: unknown, status: number, cache: string) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache } });

export async function GET(request: Request) {
  if (!limiter(getClientIp(request)).allowed)
    return reply({ error: "Too many requests." }, 429, "no-store");

  const media = new URL(request.url).searchParams.get("media");
  if (!isMediaType(media) || !hasSubcategories(media))
    return reply({ error: "Unknown category." }, 400, "no-store");

  try {
    return reply({ items: await fetchSubcategories(media) }, 200, CACHE);
  } catch (error) {
    console.error("subcategories failed", error);
    return reply({ error: "Could not load the filters." }, 500, "no-store");
  }
}
