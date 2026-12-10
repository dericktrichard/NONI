"use client";

import { useEffect, useId, useRef, useState } from "react";
import { postJson } from "@/lib/battle/client";
import type { PlusState } from "@/lib/data/plus";
import { PLUS } from "@/lib/plus/rules";
import { BuyPanel } from "./buy-panel";
import { OrderHistory } from "./order-history";

const date = (ms: number) =>
  new Date(ms).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const glaze = (value: number) => value.toLocaleString("en-US");

function Perks() {
  return (
    <div className="p-4">
      <p className="eyebrow">What you get</p>
      <ul className="mt-3 space-y-2 text-sm">
        <li className="flex items-start gap-2">
          <span className="bg-accent mt-1.5 size-1.5 shrink-0" aria-hidden />
          {glaze(PLUS.welcomeBought)} Glaze added once when Plus first starts. It can be
          spent but never staked.
        </li>
        <li className="flex items-start gap-2">
          <span className="bg-accent mt-1.5 size-1.5 shrink-0" aria-hidden />
          Your profile banner as the hero on your own home page. Only you see it.
        </li>
        <li className="flex items-start gap-2">
          <span className="bg-accent mt-1.5 size-1.5 shrink-0" aria-hidden />
          Higher daily limits: {PLUS.limits.practiceCap} practice Glaze,{" "}
          {PLUS.limits.stakesPerDay} stakes and {PLUS.limits.climbRuns} rewarded
          tournament runs a day. The daily winnings cap stays the same.
        </li>
      </ul>
    </div>
  );
}

export function PlusPanel() {
  const [plus, setPlus] = useState<PlusState | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const bodyId = useId();
  /** Kept until a purchase succeeds, so retrying can never charge twice */
  const nonce = useRef<string | null>(null);

  useEffect(() => {
    let live = true;
    void postJson<PlusState>("/api/plus", { op: "state" }).then((reply) => {
      if (live && reply.ok) setPlus(reply.data);
    });
    return () => {
      live = false;
    };
  }, []);

  async function showBanner() {
    nonce.current ??= crypto.randomUUID();
    setBusy(true);
    setNote(null);
    const reply = await postJson<PlusState>("/api/plus", {
      op: "banner",
      nonce: nonce.current,
    });
    if (reply.ok) {
      nonce.current = null;
      setPlus(reply.data);
      setNote("Done. Your banner shows on your home page.");
    } else {
      setNote(reply.error);
    }
    setBusy(false);
  }

  const active = plus?.plus === true;

  return (
    <section aria-label="NONI Plus" className="border">
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="eyebrow">NONI Plus</p>
          <p className="font-display mt-1 text-xl font-semibold">
            {plus === null
              ? "Loading..."
              : plus.plus && plus.until
                ? `Active until ${date(plus.until)}`
                : "Not active"}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-line btn-sm shrink-0"
          aria-expanded={open}
          aria-controls={bodyId}
          disabled={plus === null}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide" : active ? "Manage" : "See options"}
        </button>
      </div>

      {open && plus ? (
        <div id={bodyId} className="divide-y border-t">
          {active ? (
            <div className="p-4">
              <p className="eyebrow">Home banner</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 text-sm">
                  {plus.banner
                    ? `Active until ${date(plus.banner.until)}.`
                    : "Off. Turn it on to show your banner on your home page."}
                </p>
                <button
                  type="button"
                  className="btn btn-solid btn-sm shrink-0"
                  disabled={busy || plus.balance < PLUS.homeBanner.price}
                  onClick={() => void showBanner()}
                >
                  {busy
                    ? "Working..."
                    : `${plus.banner ? "Add" : "Show for"} ${PLUS.homeBanner.days} days, ${glaze(PLUS.homeBanner.price)} Glaze`}
                </button>
              </div>
              <p className="text-muted-foreground mt-2 text-xs">
                Needs a profile banner image and shows while Plus is active. You have{" "}
                {glaze(plus.balance)} Glaze.
              </p>
              {note ? (
                <p role="status" className="mt-2 text-sm font-medium">
                  {note}
                </p>
              ) : null}
            </div>
          ) : (
            <Perks />
          )}

          <BuyPanel />

          <OrderHistory />

          {active ? <Perks /> : null}
        </div>
      ) : null}
    </section>
  );
}
