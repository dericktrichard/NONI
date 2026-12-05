"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";

/** Downloads every character with its admin-only code as an Excel file */
export function ExportCharacters() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/characters/export", { method: "POST" });
      if (!response.ok) {
        const json = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(json?.error ?? "Something went wrong.");
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "noni-characters.xlsx";
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Export" className="mb-8 max-w-3xl border p-4">
      <p className="eyebrow">Export</p>
      <p className="text-muted-foreground mt-1 text-sm">
        Every character with its code, as an Excel file. Codes are for admins only: name each
        image after its code.
      </p>
      <button
        type="button"
        className="btn btn-line btn-sm mt-3"
        disabled={busy}
        onClick={() => void download()}
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Download className="size-4" aria-hidden />
        )}
        Download Excel file
      </button>
      {error ? (
        <p role="alert" className="border-foreground mt-3 border-l-2 pl-3 text-sm font-medium">
          {error}
        </p>
      ) : null}
    </section>
  );
}
