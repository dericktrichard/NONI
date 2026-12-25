"use client";

import { useState } from "react";
import { controlClass } from "@/components/ui/fields";
import { Modal } from "@/components/ui/modal";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import {
  TITLE_REPORT_LABELS,
  TITLE_REPORT_REASONS,
  type TitleReportReason,
} from "@/lib/profile/title-moderation";

/** Reports the custom title another player is wearing */
export function ReportTitleButton({ uid }: { uid: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<TitleReportReason | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (reason === "") return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/profile/title-report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ uid, reason, note: note.trim() }),
      });
      if (response.status === 401) {
        window.dispatchEvent(new Event(OPEN_SIGN_IN));
        setError("Sign in to report.");
        return;
      }
      if (response.ok) {
        setDone(true);
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Could not send the report.");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <p role="status" className="text-muted-foreground mt-4 text-sm">
        Thanks. A moderator will review it.
      </p>
    );

  return (
    <>
      <button type="button" className="btn btn-quiet btn-sm mt-4" onClick={() => setOpen(true)}>
        Report title
      </button>
      <Modal slim open={open} onClose={() => setOpen(false)} title="Report title">
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            <span className="eyebrow mb-1 block">Reason</span>
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value as TitleReportReason | "")}
              required
              className={controlClass}
            >
              <option value="">Choose a reason</option>
              {TITLE_REPORT_REASONS.map((value) => (
                <option key={value} value={value}>
                  {TITLE_REPORT_LABELS[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="eyebrow mb-1 block">Details (optional)</span>
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              className={controlClass}
            />
          </label>
          {error ? (
            <p role="alert" className="text-sm font-medium">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-solid btn-sm" disabled={busy || reason === ""}>
            {busy ? "Sending" : "Send report"}
          </button>
        </form>
      </Modal>
    </>
  );
}
