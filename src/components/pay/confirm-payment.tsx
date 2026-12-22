"use client";

import { useEffect, useState } from "react";
import { CopyReference } from "@/components/pay/copy-reference";

type View = "checking" | "paid" | "waiting" | "check" | "error";

const TRIES = 4;
const WAIT_MS = 3000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const TEXT: Record<View, string> = {
  checking: "Confirming your payment...",
  paid: "Payment confirmed. Your purchase has been added to your account.",
  waiting:
    "We have not seen the payment yet. If you paid, it is usually added within a minute: refresh this page, or write to us and quote the reference below.",
  check:
    "Your payment is being checked by our team. If it takes long, write to us and quote the reference below.",
  error:
    "We could not confirm this payment here. If you paid, it will still be added. Write to us and quote the reference below.",
};

/** Asks the server about this order a few times, because the payment can take a moment to settle */
export function ConfirmPayment({ reference }: { reference: string | null }) {
  const [view, setView] = useState<View>(reference ? "checking" : "waiting");

  useEffect(() => {
    if (!reference) return;
    let live = true;

    async function run() {
      for (let attempt = 0; attempt < TRIES && live; attempt += 1) {
        try {
          const response = await fetch("/api/pay/confirm", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ reference }),
          });
          const json = (await response.json().catch(() => null)) as {
            status?: string;
          } | null;
          if (!live) return;
          if (response.ok && json?.status === "paid") return setView("paid");
          if (response.ok && json?.status === "review") return setView("check");
          if (response.status === 401 || response.status === 403 || response.status === 404)
            return setView("error");
        } catch {
          // Offline or a slow answer: try again below
        }
        await sleep(WAIT_MS);
      }
      if (live) setView("waiting");
    }

    void run();
    return () => {
      live = false;
    };
  }, [reference]);

  return (
    <>
      <p role="status" className="text-muted-foreground mt-3 text-sm">
        {TEXT[view]}
      </p>
      {reference ? (
        <p className="eyebrow mt-3">
          <CopyReference reference={reference} />
        </p>
      ) : null}
    </>
  );
}
