"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NOTICES_CHANGED } from "@/lib/notices/events";

interface ClaimState {
  canClaim: boolean;
  claimAmount: number;
  streak: number;
  /** Whole hours until a new account's first claim opens, or null when it is open */
  opensIn: number | null;
}

export function DailyClaim() {
  const router = useRouter();
  const [state, setState] = useState<ClaimState | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/glaze", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: (Omit<ClaimState, "opensIn"> & { opensAt?: number }) | null) => {
        if (live && data)
          setState({
            canClaim: data.canClaim,
            claimAmount: data.claimAmount,
            streak: data.streak,
            opensIn:
              typeof data.opensAt === "number" && data.opensAt > Date.now()
                ? Math.ceil((data.opensAt - Date.now()) / 3_600_000)
                : null,
          });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  async function claim() {
    setBusy(true);
    setNote(null);
    try {
      const response = await fetch("/api/glaze/claim", { method: "POST" });
      const data = (await response.json().catch(() => null)) as {
        amount?: number;
        streak?: number;
        error?: string;
      } | null;
      if (
        response.ok &&
        typeof data?.amount === "number" &&
        typeof data.streak === "number"
      ) {
        setState((current) =>
          current ? { ...current, canClaim: false, streak: data.streak! } : current,
        );
        setNote(`+${data.amount} Glaze`);
        window.dispatchEvent(new Event(NOTICES_CHANGED));
        router.refresh();
        return;
      }
      setNote(data?.error ?? "Could not claim right now.");
    } catch {
      setNote("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!state) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t p-3 sm:px-5">
      <div className="min-w-0">
        <p className="eyebrow">Daily Glaze</p>
        <p className="text-muted-foreground mt-1 text-sm">
          {state.opensIn !== null
            ? `Your first claim opens in about ${state.opensIn} ${state.opensIn === 1 ? "hour" : "hours"}.`
            : state.canClaim
              ? `Claim ${state.claimAmount} Glaze. Day ${state.streak} of your streak.`
              : `Claimed. Streak day ${state.streak}. Come back tomorrow.`}
        </p>
      </div>
      {state.canClaim || state.opensIn !== null ? (
        <button
          type="button"
          className="btn btn-solid btn-sm"
          disabled={busy || state.opensIn !== null}
          onClick={() => void claim()}
        >
          Claim
        </button>
      ) : null}
      {note ? (
        <p role="status" className="w-full text-sm font-medium">
          {note}
        </p>
      ) : null}
    </div>
  );
}
