"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/battle/client";
import type { Costs } from "@/lib/glaze/breakeven";

const FIELDS: Array<{ key: keyof Costs; label: string; hint: string }> = [
  { key: "vercelMonthlyUsd", label: "Vercel, a month (USD)", hint: "0 on the free plan, 20 on Pro" },
  { key: "domainYearlyUsd", label: "Domain, a year (USD)", hint: "Shared out over 12 months" },
  { key: "otherMonthlyUsd", label: "Other costs, a month (USD)", hint: "Anything else you pay each month" },
  { key: "feeMpesaPct", label: "Paystack, M-Pesa (%)", hint: "Mobile money" },
  { key: "feeLocalCardPct", label: "Paystack, local card (%)", hint: "Cards charged in KES" },
  { key: "feeIntlCardPct", label: "Paystack, international card (%)", hint: "Cards charged in USD" },
];

/** The costs the break-even figures use. Saved on the server, so every admin sees the same numbers. */
export function CostsForm({ costs }: { costs: Costs }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<keyof Costs, string>>(
    () => Object.fromEntries(FIELDS.map(({ key }) => [key, String(costs[key])])) as Record<keyof Costs, string>,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const body = Object.fromEntries(FIELDS.map(({ key }) => [key, Number(values[key])]));
    const reply = await postJson<unknown>("/api/admin/costs", body);
    if (reply.ok) router.refresh();
    setMessage(reply.ok ? "Saved." : reply.error);
    setBusy(false);
  }

  return (
    <form onSubmit={(event) => void save(event)} className="mt-4 border p-4">
      <p className="eyebrow">Costs and fees</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {FIELDS.map(({ key, label, hint }) => (
          <label key={key} className="block text-sm">
            <span className="font-medium">{label}</span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              required
              value={values[key]}
              onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
              className="bg-background focus:border-foreground tabular mt-1 h-10 w-full border px-3 text-sm outline-none"
            />
            <span className="text-muted-foreground mt-1 block text-xs">{hint}</span>
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-solid btn-sm" disabled={busy}>
          {busy ? "Saving" : "Save costs"}
        </button>
        {message ? (
          <p role="status" className="text-sm">
            {message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
