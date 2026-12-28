"use client";

import { pushConfigured, usePush } from "@/hooks/use-push";

export function PushToggle() {
  const { status, busy, error, turnOn, turnOff } = usePush();
  if (!pushConfigured || status === "checking") return null;

  const hint =
    status === "unsupported"
      ? "Not available here. On iPhone, add NONI to your home screen first."
      : status === "blocked"
        ? "Blocked in your browser settings for this site."
        : status === "on"
          ? "You will get a message here when someone passes you."
          : "Get a message when someone passes you.";

  return (
    <div className="mt-3 flex items-center justify-between gap-3 border p-3">
      <p className="min-w-0 text-sm">
        Alerts on this device
        <span className="text-muted-foreground block text-xs">{hint}</span>
        {error ? (
          <span role="alert" className="block text-xs font-medium">
            {error}
          </span>
        ) : null}
      </p>
      {status === "on" || status === "off" ? (
        <button
          type="button"
          className="btn btn-line btn-sm shrink-0"
          disabled={busy}
          onClick={() => void (status === "on" ? turnOff() : turnOn())}
        >
          {status === "on" ? "Turn off" : "Turn on"}
        </button>
      ) : null}
    </div>
  );
}
