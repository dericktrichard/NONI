"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { postJson } from "@/lib/battle/client";
import type { PlusStyle as Style } from "@/lib/data/plus-style";
import { ACCENTS } from "@/lib/plus/accent";
import { cn } from "@/lib/utils";

/** Accent colour and the Plus mark switch, inside the Plus settings */
export function PlusStyle() {
  const router = useRouter();
  const [style, setStyle] = useState<Style | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void postJson<Style>("/api/plus/style", { op: "state" }).then((reply) => {
      if (live && reply.ok) setStyle(reply.data);
    });
    return () => {
      live = false;
    };
  }, []);

  async function run(body: object) {
    setBusy(true);
    setError(null);
    const reply = await postJson<Style>("/api/plus/style", body);
    if (reply.ok) {
      setStyle(reply.data);
      router.refresh();
    } else {
      setError(reply.error);
    }
    setBusy(false);
  }

  if (!style) return null;

  return (
    <div>
      <p className="text-sm font-medium">Profile accent</p>
      <p className="text-muted-foreground mt-1 text-xs">
        Colours your avatar frame and adds a stripe under your banner, while Plus is active.
      </p>
      <ul role="group" aria-label="Accent colour" className="mt-3 flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            aria-pressed={style.accent === null}
            disabled={busy}
            className={cn("btn btn-sm", style.accent === null ? "btn-solid" : "btn-line")}
            onClick={() => void run({ op: "accent", id: null })}
          >
            None
          </button>
        </li>
        {ACCENTS.map((accent) => (
          <li key={accent.id}>
            <button
              type="button"
              aria-label={accent.label}
              title={accent.label}
              aria-pressed={style.accent === accent.id}
              disabled={busy}
              className={cn(
                "size-8 border-2 transition-colors",
                style.accent === accent.id ? "border-foreground" : "border-transparent",
              )}
              style={{ backgroundColor: accent.color }}
              onClick={() => void run({ op: "accent", id: accent.id })}
            />
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 text-sm">
          <span className="font-medium">Plus mark</span>
          <span className="text-muted-foreground">{style.mark ? " · shown" : " · hidden"}</span>
        </p>
        <button
          type="button"
          aria-pressed={style.mark}
          disabled={busy}
          className={cn("btn btn-sm shrink-0", style.mark ? "btn-line" : "btn-solid")}
          onClick={() => void run({ op: "mark", on: !style.mark })}
        >
          {style.mark ? "Hide" : "Show"}
        </button>
      </div>
      <p className="text-muted-foreground mt-2 text-xs">
        The small &ldquo;Plus&rdquo; beside your name on boards, search and your profile.
      </p>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
