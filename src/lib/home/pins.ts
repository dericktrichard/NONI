import { MEDIA_TYPES } from "@/config/media";
import { PLUS_PERKS } from "@/lib/plus/rules";

/** Signed-in readers can pin this many rails, and Plus members more. Overall ranking is always next, and first when nothing is pinned. */
export const PIN_LIMIT = 2;
export const TOP_RAIL = "top";

/** How many rails this reader may pin */
export const pinLimit = (plus: boolean): number => (plus ? PLUS_PERKS.pins : PIN_LIMIT);

/** The Idols rail has this id */
export const IDOLS_RAIL = "idols";

/** The medium rails and the Idols rail can be pinned. The overall ranking has its fixed place. */
export function isPinnable(id: string): boolean {
  return (
    id === IDOLS_RAIL ||
    (id.startsWith("media-") && (MEDIA_TYPES as readonly string[]).includes(id.slice(6)))
  );
}

/** Reads a stored value defensively: valid ids only, no repeats, at most the limit */
export function cleanPins(value: unknown, limit: number = PIN_LIMIT): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item === "string" && isPinnable(item)) seen.add(item);
    if (seen.size === limit) break;
  }
  return [...seen];
}

/** The pins after clicking the pin button on a rail, or null when it cannot change (limit reached) */
export function togglePins(
  pins: readonly string[],
  id: string,
  limit: number = PIN_LIMIT,
): string[] | null {
  if (!isPinnable(id)) return null;
  if (pins.includes(id)) return pins.filter((pin) => pin !== id);
  return pins.length >= limit ? null : [...pins, id];
}

/** Pinned rails first, then the overall ranking, then the rest in their usual order */
export function orderRails<T extends { id: string }>(
  rails: readonly T[],
  pins: readonly string[],
  limit: number = PIN_LIMIT,
): T[] {
  const byId = new Map(rails.map((rail) => [rail.id, rail]));
  const pinned = cleanPins(pins, limit).flatMap((id) => byId.get(id) ?? []);
  const top = byId.get(TOP_RAIL);
  const placed = new Set([...pinned.map((rail) => rail.id), TOP_RAIL]);
  return [
    ...pinned,
    ...(top ? [top] : []),
    ...rails.filter((rail) => !placed.has(rail.id)),
  ];
}
