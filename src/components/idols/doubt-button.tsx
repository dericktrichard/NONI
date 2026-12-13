"use client";

import { ThumbsDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "@/hooks/use-session";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import { cn } from "@/lib/utils";

interface DoubtState {
  doubted: boolean;
  doubts: number;
}

export function DoubtButton({ slug }: { slug: string }) {
  const { state } = useSession();
  const user = state.status === "ready" ? state.user : null;
  const uid = user?.uid ?? null;

  const [known, setKnown] = useState<DoubtState | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    let live = true;
    fetch(`/api/idols/doubt?characterId=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: DoubtState | null) => {
        if (live && json) setKnown(json);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [uid, slug]);

  const current = uid ? known : null;
  const doubted = current?.doubted ?? false;

  async function toggle() {
    if (!user) {
      window.dispatchEvent(new Event(OPEN_SIGN_IN));
      return;
    }
    if (!user.verified) {
      setNotice("Verify your email to doubt, then sign in again.");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/idols/doubt", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ characterId: slug, value: !doubted }),
      });
      const data = (await response.json().catch(() => null)) as
        (Partial<DoubtState> & { error?: string }) | null;
      if (response.ok && data && typeof data.doubted === "boolean" && typeof data.doubts === "number") {
        setKnown({ doubted: data.doubted, doubts: data.doubts });
        setNotice("Counted at the next daily recount.");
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
    <div>
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={doubted}
        className="btn btn-line btn-sm gap-2"
      >
        <ThumbsDown className={cn("size-4", doubted && "fill-current")} aria-hidden />
        {doubted ? "Doubted" : "Doubt"}
        {current ? <span className="tabular text-muted-foreground">{current.doubts}</span> : null}
      </button>
      {notice ? (
        <p role="status" className="mt-2 text-xs font-medium">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
