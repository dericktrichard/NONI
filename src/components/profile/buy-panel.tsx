"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { postJson } from "@/lib/battle/client";
import type { PriceItem } from "@/lib/pay/prices";

interface Offer {
  enabled: boolean;
  items: PriceItem[];
}

/** Mounted only while the Plus card is open, so prices load when someone looks at them */
export function BuyPanel() {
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
      <p className="eyebrow mb-3">Buy</p>
      {offer === null ? (
        note ? null : (
          <p className="text-muted-foreground text-sm">Loading prices...</p>
        )
      ) : !offer.enabled ? (
        <p className="text-muted-foreground text-sm">Purchases are not open yet.</p>
      ) : (
        <div>
          <ul className="divide-y border">
            {offer.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 p-3">
                <span className="text-sm">
                  {item.label}
                  {item.kind === "glaze" ? (
                    <span className="text-muted-foreground block text-xs">
                      Spend-only, never staked
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  className="btn btn-line btn-sm shrink-0"
                  disabled={!agreed || busy !== null}
                  onClick={() => void buy(item.id)}
                >
                  {busy === item.id ? "Opening..." : item.price}
                </button>
              </li>
            ))}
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
            You pay on Paystack with a card or M-PESA. Plus is a one-off pass and never
            renews by itself. Buying it again adds days to the end of your current period.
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
