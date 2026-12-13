"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/hooks/use-session";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import { AURA } from "@/lib/aura/rules";
import { cn } from "@/lib/utils";

interface Summary {
  score: number | null;
  votes: number;
}

const POINTS = Array.from({ length: AURA.max + 1 }, (_, point) => point);

/** Aura is how a character feels, not how strong it is. It never changes the rank. */
export function AuraPanel({
  slug,
  name,
  initial,
}: {
  slug: string;
  name: string;
  initial: Summary;
}) {
  const { state } = useSession();
  const user = state.status === "ready" ? state.user : null;
  const uid = user?.uid ?? null;

  const [shown, setShown] = useState<Summary>(initial);
  const [mine, setMine] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    let live = true;
    fetch(`/api/aura?characterId=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: (Summary & { mine: number | null }) | null) => {
        if (!live || !json) return;
        setMine(json.mine);
        setShown({ score: json.score, votes: json.votes });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [uid, slug]);

  const current = uid ? mine : null;

  async function vote(value: number) {
    if (!user) {
      window.dispatchEvent(new Event(OPEN_SIGN_IN));
      return;
    }
    if (!user.verified) {
      setNotice("Verify your email to give aura, then sign in again.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/aura", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ characterId: slug, value }),
      });
      const data = (await response.json().catch(() => null)) as
        | (Partial<Summary> & { mine?: number | null; error?: string })
        | null;
      if (response.ok && data && typeof data.votes === "number") {
        setMine(typeof data.mine === "number" ? data.mine : value);
        setShown({ score: typeof data.score === "number" ? data.score : null, votes: data.votes });
      } else {
        setNotice(data?.error ?? "Could not save that.");
      }
    } catch {
      setNotice("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border p-4">
      <p className="eyebrow">Aura</p>
      <p className="tabular font-display mt-2 text-3xl font-semibold">
        {shown.score === null ? "--" : shown.score.toFixed(1)}
      </p>
      <p className="text-muted-foreground mt-1 text-xs">
        {shown.score === null
          ? `${shown.votes} of ${AURA.minVotes} votes needed to rank`
          : `${shown.votes} ${shown.votes === 1 ? "vote" : "votes"}`}
      </p>

      <div role="group" aria-label={`Give ${name} aura`} className="mt-3 grid grid-cols-11 gap-1">
        {POINTS.map((point) => (
          <button
            key={point}
            type="button"
            disabled={busy}
            aria-pressed={current === point}
            onClick={() => void vote(point)}
            className={cn(
              "tabular h-8 border px-0 text-xs font-medium transition-colors",
              current === point
                ? "border-foreground bg-foreground text-background"
                : "hover:bg-foreground/10",
            )}
          >
            {point}
          </button>
        ))}
      </div>
      <p className="text-muted-foreground mt-2 text-xs">
        {current === null
          ? `Give ${name} 0 to ${AURA.max}. Aura is presence, not power, and never changes the rank.`
          : `Your aura: ${current}. Tap another number to change it.`}
      </p>
      {notice ? (
        <p role="status" className="mt-2 text-xs font-medium">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
