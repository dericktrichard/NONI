"use client";

import { useState } from "react";
import { Field, controlClass } from "@/components/ui/fields";
import { useSession } from "@/hooks/use-session";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import {
  IMAGE_REPORT_LABELS,
  IMAGE_REPORT_REASONS,
  type ImageReportReason,
} from "@/lib/characters/image-reports";

/** Anyone signed in can report an image. A copyright claim goes to the top of the review queue. */
export function ReportCharacterImage({ slug }: { slug: string }) {
  const { state } = useSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ImageReportReason>("copyright");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const signedIn = state.status === "ready" && state.user !== null;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/characters/image-report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, reason, note: note.trim() }),
      });
      if (response.ok) {
        setDone(true);
        return;
      }
      const json = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Could not send the report.");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="eyebrow self-center">
        Report sent. Thank you.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-quiet btn-sm"
        onClick={() =>
          signedIn ? setOpen(true) : window.dispatchEvent(new Event(OPEN_SIGN_IN))
        }
      >
        Report image
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="w-full max-w-md space-y-3 border p-3">
      <Field label="Reason">
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as ImageReportReason)}
          className={controlClass}
        >
          {IMAGE_REPORT_REASONS.map((value) => (
            <option key={value} value={value}>
              {IMAGE_REPORT_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Details (optional)">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={300}
          rows={3}
          className={`${controlClass} h-auto py-2`}
        />
      </Field>
      {reason === "copyright" ? (
        <p className="text-muted-foreground text-xs">
          Say who you are and where the original is. We review copyright reports first.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-solid btn-sm" disabled={busy}>
          Send report
        </button>
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
