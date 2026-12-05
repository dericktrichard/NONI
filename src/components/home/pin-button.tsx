"use client";

import { Pin, PinOff } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/hooks/use-session";
import { isPinnable, togglePins } from "@/lib/home/pins";

/** Pins or unpins a rail. Shown only to signed-in readers. */
export function PinButton({ railId, title }: { railId: string; title: string }) {
  const { state, refresh } = useSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const user = state.status === "ready" ? state.user : null;
  if (!user?.verified || !isPinnable(railId)) return null;

  const pins = user.pins ?? [];
  const pinned = pins.includes(railId);

  async function toggle() {
    const next = togglePins(pins, railId);
    if (!next) {
      setNote("Pin limit is 2");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const response = await fetch("/api/pins", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rails: next }),
      });
      if (response.ok) {
        await refresh();
      } else {
        const json = (await response.json().catch(() => null)) as { error?: string } | null;
        setNote(json?.error ?? "Could not pin");
      }
    } catch {
      setNote("Network error");
    } finally {
      setBusy(false);
    }
  }

  const Icon = pinned ? PinOff : Pin;
  return (
    <>
      {note ? (
        <span role="status" className="eyebrow">
          {note}
        </span>
      ) : null}
      <button
        type="button"
        aria-pressed={pinned}
        aria-label={`${pinned ? "Unpin" : "Pin"} ${title}`}
        title={pinned ? "Unpin" : "Pin to the top"}
        disabled={busy}
        onClick={() => void toggle()}
        className="hover:bg-muted grid size-10 place-items-center transition-colors"
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </>
  );
}
