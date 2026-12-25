"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "noni-profile-tab";
const listeners = new Set<() => void>();
/** Used when the browser blocks storage, so the tabs still switch */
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

/** The tab last opened on a profile. It is null on the server, so the first paint matches. */
export function useStoredTab() {
  const stored = useSyncExternalStore(subscribe, read, () => null);
  const store = useCallback((id: string) => {
    memory = id;
    try {
      window.localStorage.setItem(KEY, id);
    } catch {}
    listeners.forEach((listener) => listener());
  }, []);
  return [stored, store] as const;
}
