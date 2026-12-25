"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parsePrefs, serializePrefs, type MusicPrefs } from "@/lib/music/prefs";

const KEY = "noni-music";
const listeners = new Set<() => void>();
/** Used when the browser blocks storage, so the controls still work */
let memory: string | null = null;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

function read(): string | null {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Volume, mute, shuffle and repeat, remembered on this device */
export function useMusicPrefs() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const prefs = useMemo(() => parsePrefs(raw), [raw]);
  const update = useCallback((patch: Partial<MusicPrefs>) => {
    memory = serializePrefs({ ...parsePrefs(read()), ...patch });
    try {
      window.localStorage.setItem(KEY, memory);
    } catch {}
    listeners.forEach((listener) => listener());
  }, []);
  return [prefs, update] as const;
}
