"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { controlClass } from "@/components/ui/fields";
import { OPEN_SIGN_IN } from "@/lib/auth/events";

interface OwnArgumentToolsProps {
  a: string;
  b: string;
  body: string;
}

type Mode = "idle" | "edit" | "delete";

export function OwnArgumentTools({ a, b, body }: OwnArgumentToolsProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("idle");
  const [draft, setDraft] = useState(body);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function send(path: string, payload: object) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ a, b, ...payload }),
      });
      if (response.status === 401) {
        window.dispatchEvent(new Event(OPEN_SIGN_IN));
        setMessage("Sign in again to continue.");
        return;
      }
      if (response.ok) {
        setMode("idle");
        router.refresh();
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setMessage(data?.error ?? "That did not work.");
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const trimmed = draft.trim();
  const canSave = trimmed.length >= 20 && trimmed !== body;

  return (
    <div className="mt-3">
      {mode === "edit" ? (
        <div className="space-y-2">
          <label className="block text-sm">
            <span className="sr-only">Edit your argument</span>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={1000}
              rows={5}
              className={`${controlClass} h-auto py-2`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-solid btn-sm"
              disabled={busy || !canSave}
              onClick={() => void send("/api/matchups/arguments/edit", { body: trimmed })}
            >
              {busy ? "Saving" : "Save"}
            </button>
            <button
              type="button"
              className="btn btn-line btn-sm"
              disabled={busy}
              onClick={() => {
                setDraft(body);
                setMode("idle");
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : mode === "delete" ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>Delete your argument and its votes?</span>
          <button
            type="button"
            className="btn btn-solid btn-sm"
            disabled={busy}
            onClick={() => void send("/api/matchups/arguments/remove", {})}
          >
            {busy ? "Deleting" : "Delete"}
          </button>
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={busy}
            onClick={() => setMode("idle")}
          >
            Keep
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            className="btn btn-line btn-sm"
            onClick={() => {
              setDraft(body);
              setMode("edit");
            }}
          >
            Edit
          </button>
          <button type="button" className="btn btn-line btn-sm" onClick={() => setMode("delete")}>
            Delete
          </button>
        </div>
      )}
      {message ? (
        <p role="status" className="mt-2 text-sm">
          {message}
        </p>
      ) : null}
    </div>
  );
}
