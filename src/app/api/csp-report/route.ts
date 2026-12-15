export const runtime = "nodejs";

const MAX_BYTES = 8 * 1024;
const WINDOW_MS = 60_000;
const LIMIT = 60;

let windowStart = 0;
let count = 0;

/** Short and without a query string, so a log line never carries a token or a long address */
const clip = (value: unknown): string =>
  typeof value === "string" ? value.split("?")[0]!.slice(0, 200) : "";

const done = () => new Response(null, { status: 204 });

/** Browsers post a note here when a page breaks the Content-Security-Policy. It only writes a log line. */
export async function POST(request: Request) {
  const now = Date.now();
  if (now - windowStart > WINDOW_MS) {
    windowStart = now;
    count = 0;
  }
  count += 1;
  if (count > LIMIT) return done();
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return done();

  const text = await request.text().catch(() => "");
  if (text.length === 0 || text.length > MAX_BYTES) return done();

  try {
    const data = JSON.parse(text) as unknown;
    const first = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
    const inner = (first?.["csp-report"] ?? first?.body ?? {}) as Record<string, unknown>;
    console.error("csp violation", {
      directive: clip(inner["violated-directive"] ?? inner.effectiveDirective),
      blocked: clip(inner["blocked-uri"] ?? inner.blockedURL),
      page: clip(inner["document-uri"] ?? inner.documentURL),
      // Which script and line broke the rule, so a blocked "eval" can be traced
      source: clip(inner["source-file"] ?? inner.sourceFile),
      line: Number(inner["line-number"] ?? inner.lineNumber) || 0,
      sample: clip(inner["script-sample"] ?? inner.sample).slice(0, 80),
    });
  } catch {
    /* not a report we understand */
  }
  return done();
}
