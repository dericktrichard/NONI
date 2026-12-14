"use client";

import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import { postJson } from "@/lib/battle/client";
import type { PriceItem } from "@/lib/pay/prices";

interface Offer {
  enabled: boolean;
  items: PriceItem[];
}

/** Mounted only while the Plus card is open, so prices load when someone looks at them */
export function BuyPanel({ perks }: { perks: ReactNode }) {
  const base = useId();
  const [shown, setShown] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void postJson<Offer>("/api/pay/prices", {}).then((reply) => {
      if (!live) return;
      if (reply.ok) setOffer(reply.data);
      else setNote(reply.error);
    });
    return () => {
      live = false;
    };
  }, []);

  async function buy(id: string) {
    setBusy(id);
    setNote(null);
    const reply = await postJson<{ url: string }>("/api/pay/checkout", {
      product: id,
      adult: true,
    });
    if (reply.ok) {
      window.location.assign(reply.data.url);
      return;
    }
    setNote(reply.error);
    setBusy(null);
  }

  return (
    <div className="p-4">
      {offer === null ? (
        note ? null : <p className="text-muted-foreground text-sm">Loading prices...</p>
      ) : !offer.enabled ? (
        <p className="text-muted-foreground text-sm">Purchases are not open yet.</p>
      ) : (
        <div>
          <ul className="divide-y border">
            {offer.items.map((item) => {
              const open = shown === item.id;
              const panel = `${base}-${item.id}`;
              return (
                <li key={item.id} className="p-3">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left text-sm"
                      aria-expanded={open}
                      aria-controls={panel}
                      onClick={() => setShown(open ? null : item.id)}
                    >
                      <span className="text-muted-foreground w-3 shrink-0 text-xs" aria-hidden>
                        {open ? "−" : "+"}
                      </span>
                      <span>{item.label}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm shrink-0"
                      disabled={!agreed || busy !== null}
                      onClick={() => void buy(item.id)}
                    >
                      {busy === item.id ? "Opening..." : item.price}
                    </button>
                  </div>
                  {open ? (
                    <div id={panel} className="mt-2 pl-5">
                      {item.kind === "glaze" ? (
                        <p className="text-sm">Spend only, never staked.</p>
                      ) : (
                        perks
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <label className="mt-3 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            <span>
              I am 18 or older and accept the{" "}
              <Link href="/terms#sale" className="underline">
                terms of sale
              </Link>
              .
            </span>
          </label>
          <p className="text-muted-foreground mt-2 text-xs">
            Pay by card or M-PESA on Paystack. Plus is a one-off pass; buying again adds days.
          </p>
        </div>
      )}
      {note ? (
        <p role="status" className="mt-2 text-sm font-medium">
          {note}
        </p>
      ) : null}
    </div>
  );
}
