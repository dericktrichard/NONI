import { SLUG_RE } from "@/lib/firebase/paths";

const MAX_SLUG = 80;

/** A matchup address is /matchups/<slug>/<other slug>. Anything else cannot be a real page, so it is refused before any database read. */
export function validMatchupPath(pathname: string): boolean {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length !== 3 || parts[0] !== "matchups") return false;
  const [, a = "", b = ""] = parts;
  return a !== b && [a, b].every((slug) => slug.length <= MAX_SLUG && SLUG_RE.test(slug));
}
