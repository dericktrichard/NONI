"use client";

import { useState } from "react";
import { CopyReference } from "@/components/pay/copy-reference";
import { postJson } from "@/lib/battle/client";
import type { OrderRow } from "@/lib/pay/orders-view";

const date = (ms: number) =>
  ms > 0
    ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";

/** Loads only when asked, so opening the Plus card costs no extra request */
export function OrderHistory() {
  const [rows, setRows] = useState<OrderRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setBusy(true);
    setError(null);
    const reply = await postJson<{ items: OrderRow[] }>("/api/pay/orders", {});
    if (reply.ok) setRows(reply.data.items);
    else setError(reply.error);
    setBusy(false);
  }

  return (
    <div className="p-4">
      <p className="eyebrow">Purchases</p>
      {rows === null ? (
        <button
          type="button"
          className="btn btn-line btn-sm mt-3"
          disabled={busy}
          onClick={() => void load()}
        >
          {busy ? "Loading..." : "Purchase history"}
        </button>
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground mt-2 text-sm">No purchases yet.</p>
      ) : (
        <ul className="mt-3 divide-y border">
          {rows.map((row) => (
            <li key={row.reference} className="p-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{row.label}</span>
                <span className="tabular shrink-0">{row.price}</span>
              </div>
              <div className="text-muted-foreground mt-1 flex flex-wrap justify-between gap-x-3 text-xs">
                <span>
                  {row.status}
                  {row.at > 0 ? `, ${date(row.at)}` : ""}
                </span>
                <CopyReference reference={row.reference} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium">
          {error}
        </p>
      ) : null}
      {rows && rows.length > 0 ? (
        <p className="text-muted-foreground mt-2 text-xs">Use Copy to get the full order reference if you write to us.</p>
      ) : null}
    </div>
  );
}
