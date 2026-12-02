import type { BankRow } from "@/lib/data/banks";
import type { FanGroup } from "@/lib/data/fan-groups";
import type { BoardRow } from "@/lib/standing/types";

export interface StripData {
  glaze: BoardRow[];
  champions: BoardRow[];
  fan: FanGroup | null;
  banks: BankRow[];
}

export const isEmptyStrip = (data: StripData): boolean =>
  data.glaze.length === 0 &&
  data.champions.length === 0 &&
  !data.fan &&
  data.banks.length === 0;

/** Checks the shape of a reply before the page uses it. Null when anything is off. */
export function parseStrip(value: unknown): StripData | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v.glaze) || !Array.isArray(v.champions) || !Array.isArray(v.banks))
    return null;
  const fan = v.fan ?? null;
  if (fan !== null && typeof fan !== "object") return null;
  return {
    glaze: v.glaze as BoardRow[],
    champions: v.champions as BoardRow[],
    fan: fan as FanGroup | null,
    banks: v.banks as BankRow[],
  };
}
