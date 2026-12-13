"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Change = { action: "add"; handle: string } | { action: "remove"; uid: string };

function useChange() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(change: Change, done: string): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(change),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setMessage(data?.error ?? "That did not work.");
        return false;
      }
      setMessage(done);
      router.refresh();
      return true;
    } catch {
      setMessage("Network error. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, run };
}

export function AddModerator() {
  const { busy, message, run } = useChange();
  const [handle, setHandle] = useState("");

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void run({ action: "add", handle }, "Moderator added. They must sign in again.").then(
          (ok) => ok && setHandle(""),
        );
      }}
    >
      <label className="text-sm">
        <span className="eyebrow block">Handle</span>
        <input
          value={handle}
          onChange={(event) => setHandle(event.target.value)}
          maxLength={40}
          placeholder="@handle"
          className="bg-background focus:border-foreground h-10 w-56 border px-3 text-sm outline-none"
        />
      </label>
      <button type="submit" className="btn btn-solid btn-sm" disabled={busy || handle.trim() === ""}>
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        Make moderator
      </button>
      {message ? (
        <p role="status" className="w-full text-sm font-medium">
          {message}
        </p>
      ) : null}
    </form>
  );
}

export function RemoveModerator({ uid }: { uid: string }) {
  const { busy, message, run } = useChange();
  const [sure, setSure] = useState(false);

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {sure ? (
        <>
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={busy}
            onClick={() => void run({ action: "remove", uid }, "Removed.")}
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            Yes, remove
          </button>
          <button type="button" className="btn btn-line btn-sm" onClick={() => setSure(false)}>
            Keep
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-line btn-sm" onClick={() => setSure(true)}>
          Remove
        </button>
      )}
      {message ? (
        <span role="status" className="text-xs">
          {message}
        </span>
      ) : null}
    </span>
  );
}
