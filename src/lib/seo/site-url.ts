/** The public address, without a trailing slash. Falls back to localhost for local work. */
export function siteUrl(raw: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  const value = (raw ?? "").trim() || "http://localhost:3000";
  return value.replace(/\/+$/, "");
}
