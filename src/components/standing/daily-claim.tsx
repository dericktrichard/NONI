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

  const locked = state.opensIn !== null;
  const detail = locked
    ? `Opens in about ${state.opensIn} ${state.opensIn === 1 ? "hour" : "hours"}`
    : `Streak day ${state.streak}`;

  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
      <p className="min-w-0 text-sm">
        <span className="eyebrow">Daily</span>
        <span className="text-muted-foreground ml-2">{detail}</span>
      </p>
      {state.canClaim && !locked ? (
        <button
          type="button"
          className="btn btn-solid btn-sm shrink-0"
          disabled={busy}
          onClick={() => void claim()}
        >
          Claim +{state.claimAmount}
        </button>
      ) : (
        <span className="eyebrow shrink-0">{locked ? "Locked" : "Claimed"}</span>
      )}
      {note ? (
        <p role="status" className="w-full text-sm font-medium">
          {note}
        </p>
      ) : null}
    </div>
  );
}
