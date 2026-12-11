import { SLUG_RE } from "@/lib/firebase/paths";

/** The character a ledger line paid into, from its reason ("bank goku"), or null for any other line */
export function bankSlugFromReason(reason: unknown): string | null {
  if (typeof reason !== "string" || !reason.startsWith("bank ")) return null;
  const slug = reason.slice(5);
  return slug.length <= 80 && SLUG_RE.test(slug) ? slug : null;
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const parts: T[][] = [];
  for (let i = 0; i < items.length; i += size) parts.push(items.slice(i, i + size));
  return parts;
}
