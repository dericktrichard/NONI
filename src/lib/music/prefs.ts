import type { Repeat } from "@/lib/music/queue";

export interface MusicPrefs {
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: Repeat;
}

export const DEFAULT_PREFS: MusicPrefs = { volume: 0.7, muted: false, shuffle: false, repeat: "off" };

const REPEATS: readonly string[] = ["off", "all", "one"];

/** Reads what was saved last time, falling back to the defaults for anything missing or odd */
export function parsePrefs(raw: string | null): MusicPrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    return {
      volume:
        typeof data.volume === "number" && Number.isFinite(data.volume)
          ? Math.min(1, Math.max(0, data.volume))
          : DEFAULT_PREFS.volume,
      muted: data.muted === true,
      shuffle: data.shuffle === true,
      repeat: REPEATS.includes(data.repeat as string) ? (data.repeat as Repeat) : "off",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export const serializePrefs = (prefs: MusicPrefs): string => JSON.stringify(prefs);
