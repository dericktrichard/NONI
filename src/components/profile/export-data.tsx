"use client";

import { useState } from "react";

export function ExportData() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account/export", { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Could not prepare your data. Try again.");
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "noni-data.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground min-w-0 flex-1 text-sm">
        A copy of your data as a file: profile, Glaze history, favourites, lists, feats,
        arguments, votes and purchases.
      </p>
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={() => void download()}
        disabled={busy}
      >
        {busy ? "Preparing" : "Download my data"}
      </button>
      {error ? (
        <p role="alert" className="w-full text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
