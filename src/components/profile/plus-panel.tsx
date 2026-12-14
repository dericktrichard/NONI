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
  const dot = <span className="bg-accent mt-1.5 size-1.5 shrink-0" aria-hidden />;
  return (
    <ul className="space-y-2 text-sm">
      <li className="flex items-start gap-2">
        {dot}
        {glaze(PLUS.welcomeBought)} Glaze once at the start. Spend only.
      </li>
      <li className="flex items-start gap-2">
        {dot}
        Your banner as the hero on your home page.
      </li>
      <li className="flex items-start gap-2">
        {dot}
        Daily: {PLUS.limits.practiceCap} practice Glaze, {PLUS.limits.stakesPerDay} stakes,{" "}
        {PLUS.limits.climbRuns} tournament runs.
      </li>
    </ul>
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
          <p className="font-display text-xl font-semibold">NONI Plus</p>
          {plus?.plus && plus.until ? (
            <p className="text-muted-foreground mt-0.5 text-xs">Until {date(plus.until)}</p>
          ) : null}
        </div>
        <button
          type="button"
          className={`btn btn-sm shrink-0 ${open ? "btn-line" : "btn-solid"}`}
          aria-expanded={open}
          aria-controls={bodyId}
          disabled={plus === null}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Hide" : active ? "Manage" : "Activate"}
        </button>
      </div>

      {open && plus ? (
        <div id={bodyId} className="divide-y border-t">
          {active ? (
            <div className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 text-sm">
                  <span className="font-medium">Home banner</span>
                  <span className="text-muted-foreground">
                    {plus.banner ? ` · until ${date(plus.banner.until)}` : " · off"}
                  </span>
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
                Needs a profile banner. You have {glaze(plus.balance)} Glaze.
              </p>
              {note ? (
                <p role="status" className="mt-2 text-sm font-medium">
                  {note}
                </p>
              ) : null}
            </div>
          ) : null}

          <BuyPanel perks={<Perks />} />

          <OrderHistory />
        </div>
      ) : null}
    </section>
  );
}
