"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Action = "publish-all" | "rerank";

export function IdolActions({ drafts }: { drafts: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Action | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: Action) {
    setBusy(action);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/idols/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json().catch(() => null)) as {
        published?: number;
        changed?: number;
        error?: string;
      } | null;
      if (!response.ok) {
        setMessage(data?.error ?? "That did not work.");
        return;
      }
      setMessage(
        action === "publish-all"
          ? `Published ${data?.published ?? 0}. Ranks updated.`
          : `Ranks updated. ${data?.changed ?? 0} changed.`,
      );
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn btn-solid btn-sm"
        disabled={busy !== null || drafts === 0}
        onClick={() => void run("publish-all")}
      >
        {busy === "publish-all" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {drafts > 0 ? `Publish ${drafts} drafts` : "No drafts"}
      </button>
      <button
        type="button"
        className="btn btn-line btn-sm"
        disabled={busy !== null}
        onClick={() => void run("rerank")}
      >
        {busy === "rerank" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        Recompute ranks
      </button>
      {message ? (
        <span role="status" className="text-sm">
          {message}
        </span>
      ) : null}
    </div>
  );
}
