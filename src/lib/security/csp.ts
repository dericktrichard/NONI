/**
 * The Content-Security-Policy: which sites the browser may load scripts, images, frames and
 * connections from. Plain strings only, so next.config.ts can import it.
 * It starts report-only (it logs, it blocks nothing). Set CSP_ENFORCE=1 to start blocking.
 */
export interface CspOptions {
  /** Origin of the image bucket, for example https://pub-xxxx.r2.dev */
  imageOrigin: string | null;
  extraImageOrigins?: readonly string[];
  /** next dev: needs eval and a websocket for hot reload */
  dev: boolean;
  /** A Vercel preview deployment: the preview toolbar needs a few extra sites */
  preview: boolean;
  /** Origin that serves music files. Leave out to add no media rule; null means our own files only. */
  mediaOrigin?: string | null;
}

const FIREBASE = [
  "https://identitytoolkit.googleapis.com",
  "https://securetoken.googleapis.com",
  "https://www.googleapis.com",
  "https://firebaseinstallations.googleapis.com",
];

export function buildCsp({
  imageOrigin,
  extraImageOrigins = [],
  dev,
  preview,
  mediaOrigin,
}: CspOptions): string {
  const vercel = preview ? ["https://vercel.live"] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js writes small inline scripts into every page, so inline scripts stay allowed for now
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'"] : []),
      "https://apis.google.com",
      ...vercel,
    ],
    "style-src": ["'self'", "'unsafe-inline'", ...vercel],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      ...(imageOrigin ? [imageOrigin] : []),
      ...extraImageOrigins,
      ...vercel,
    ],
    "font-src": ["'self'", "data:", ...vercel, ...(preview ? ["https://assets.vercel.com"] : [])],
    "connect-src": [
      "'self'",
      ...FIREBASE,
      ...(dev ? ["ws:", "wss:"] : []),
      ...vercel,
      ...(preview ? ["wss://*.pusher.com"] : []),
    ],
    "frame-src": ["'self'", "https://accounts.google.com", "https://*.firebaseapp.com", ...vercel],
    ...(mediaOrigin !== undefined
      ? { "media-src": ["'self'", "blob:", ...(mediaOrigin ? [mediaOrigin] : [])] }
      : {}),
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "report-uri": ["/api/csp-report"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
