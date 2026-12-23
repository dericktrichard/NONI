"use client";

import { useEffect, useId, useState } from "react";
import { publishBanner } from "@/hooks/use-personal-banner";
import { postJson } from "@/lib/battle/client";
import type { PlusState } from "@/lib/data/plus";
import { PLUS, PLUS_PERKS } from "@/lib/plus/rules";
import { BuyPanel } from "./buy-panel";
import { PlusStyle } from "./plus-style";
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
        Your banner as the hero on your home page, free to switch on and off.
      </li>
      <li className="flex items-start gap-2">
        {dot}
        Daily: {PLUS.limits.practiceCap} practice Glaze, {PLUS.limits.stakesPerDay} stakes,{" "}
        {PLUS.limits.climbRuns} tournament runs.
      </li>
      <li className="flex items-start gap-2">
        {dot}
        Pin {PLUS_PERKS.pins} home rails and favourite up to {PLUS_PERKS.favourites}.
      </li>
      <li className="flex items-start gap-2">
        {dot}
        A profile accent colour and a Plus mark beside your name.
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

  useEffect(() => {
    let live = true;
    void postJson<PlusState>("/api/plus", { op: "state" }).then((reply) => {
      if (live && reply.ok) setPlus(reply.data);
    });
    return () => {
      live = false;
    };
  }, []);

  async function setBanner(on: boolean) {
    setBusy(true);
    setNote(null);
    const reply = await postJson<PlusState>("/api/plus", { op: "banner", on });
    if (reply.ok) {
      setPlus(reply.data);
      // The home page reads this at once, without another request
      publishBanner(reply.data.banner);
      setNote(on ? "Your banner shows on your home page." : "Your home page banner is off.");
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
                    {plus.banner ? " · showing" : plus.bannerOn ? " · on" : " · off"}
                  </span>
                </p>
                <button
                  type="button"
                  className={`btn btn-sm shrink-0 ${plus.bannerOn ? "btn-line" : "btn-solid"}`}
                  aria-pressed={plus.bannerOn}
                  disabled={busy || (!plus.bannerOn && !plus.hasBanner)}
                  onClick={() => void setBanner(!plus.bannerOn)}
                >
                  {busy ? "Working..." : plus.bannerOn ? "Turn off" : "Turn on"}
                </button>
              </div>
              <p className="text-muted-foreground mt-2 text-xs">
                {plus.hasBanner
                  ? "Switch it on or off any time."
                  : "Set a profile banner image first."}
              </p>
              {note ? (
                <p role="status" className="mt-2 text-sm font-medium">
                  {note}
                </p>
              ) : null}
              <div className="mt-4 border-t pt-4">
                <PlusStyle />
              </div>
            </div>
          ) : null}

          <BuyPanel perks={<Perks />} />

          <OrderHistory />
        </div>
      ) : null}
    </section>
  );
}
