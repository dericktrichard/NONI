"use client";

import { useCallback, useRef, useState } from "react";
import { idolTerm, type IdolHit } from "@/lib/belief/search";

const DELAY_MS = 260;

/** Matches idols by name or alias. Pass an empty string to clear. */
export function useIdolSearch() {
  const [idols, setIdols] = useState<IdolHit[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(0);

  const find = useCallback((value: string) => {
    clearTimeout(timer.current);
    const ticket = ++latest.current;
    const term = idolTerm(value);
    if (!term) {
      setIdols([]);
      return;
    }

    timer.current = setTimeout(async () => {
      try {
        const response = await fetch(`/api/idols/search?q=${encodeURIComponent(term)}`);
        const data = response.ok ? ((await response.json()) as { idols: IdolHit[] }) : null;
        if (ticket === latest.current) setIdols(data?.idols ?? []);
      } catch {
        if (ticket === latest.current) setIdols([]);
      }
    }, DELAY_MS);
  }, []);

  return { idols, find };
}
