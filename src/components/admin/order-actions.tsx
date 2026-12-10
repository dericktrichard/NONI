"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/battle/client";

interface OrderActionsProps {
  reference: string;
  status: string;
  flagged: boolean;
}

/** A reversal asks twice, because it takes Glaze or Plus away from a person */
export function OrderActions({ reference, status, flagged }: OrderActionsProps) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<"refund" | "dispute" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(body: object) {
    setBusy(true);
    setError(null);
    const reply = await postJson<unknown>("/api/admin/orders", body);
    if (reply.ok) {
      setConfirm(null);
      router.refresh();
    } else {
      setError(reply.error);
    }
    setBusy(false);
  }

  if (status !== "paid" && !flagged) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "paid" && confirm === null ? (
        <>
          <button type="button" className="btn btn-line btn-sm" onClick={() => setConfirm("refund")}>
            Refund
          </button>
          <button type="button" className="btn btn-line btn-sm" onClick={() => setConfirm("dispute")}>
            Chargeback
          </button>
        </>
      ) : null}
      {confirm !== null ? (
        <>
          <span className="text-sm">
            Take back what this order gave and mark it {confirm === "refund" ? "refunded" : "disputed"}?
          </span>
          <button
            type="button"
            className="btn btn-solid btn-sm"
            disabled={busy}
            onClick={() => void send({ op: "reverse", reference, kind: confirm })}
          >
            {busy ? "Working..." : "Yes, reverse it"}
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            disabled={busy}
            onClick={() => setConfirm(null)}
          >
            Cancel
          </button>
        </>
      ) : null}
      {flagged ? (
        <button
          type="button"
          className="btn btn-line btn-sm"
          disabled={busy}
          onClick={() => void send({ op: "unflag", reference })}
        >
          Allow purchases again
        </button>
      ) : null}
      {error ? (
        <p role="alert" className="w-full text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
