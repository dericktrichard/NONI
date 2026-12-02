"use client";

import { useEffect, useState } from "react";
import { LeaderboardStrip } from "@/components/home/leaderboard-strip";
import { isEmptyStrip, parseStrip, type StripData } from "@/lib/home/strip";

/** Shows the strip built with the page at once, then swaps in the shared three minute copy */
export function LiveStrip({ initial }: { initial: StripData }) {
  const [data, setData] = useState(initial);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/home/strip", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: unknown) => {
        const next = parseStrip(payload);
        if (!next) return;
        if (isEmptyStrip(next) && !isEmptyStrip(initial)) return;
        setData(next);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [initial]);

  return <LeaderboardStrip {...data} />;
}
