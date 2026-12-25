"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postJson } from "@/lib/battle/client";

interface Preview {
  positions: string[];
  amount: number;
  claimed: boolean;
}

export function TopReward({ boards }: { boards: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!boards) return;
    let live = true;
    postJson<Preview>("/api/glaze/top", { preview: true })
      .then((reply) => {
        if (live && reply.ok) setState(reply.data);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [boards]);

  async function claim() {
    setBusy(true);
    setNote(null);
    const reply = await postJson<{ amount: number }>("/api/glaze/top", {
      preview: false,
    });
    if (reply.ok) {
      setState((current) => (current ? { ...current, claimed: true } : current));
      setNote(`+${reply.data.amount} Glaze`);
      router.refresh();
    } else {
      setNote(reply.error);
    }
    setBusy(false);
  }

  if (!boards || !state) return null;

  const holding = state.positions.length > 0;
  const detail = state.claimed
    ? "Claimed today"
    : holding
      ? state.positions.join(", ")
      : "Hold No. 1 on a board to earn";

  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
      <p className="min-w-0 text-sm">
        <span className="eyebrow">Top reward</span>
        <span className="text-muted-foreground ml-2">{detail}</span>
      </p>
      {holding && !state.claimed ? (
        <button
          type="button"
          className="btn btn-solid btn-sm shrink-0"
          disabled={busy}
          onClick={() => void claim()}
        >
          Claim +{state.amount}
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
