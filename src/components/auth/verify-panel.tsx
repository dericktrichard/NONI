"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmVerified, resendVerification } from "@/lib/auth/client";
import { describeAuthError } from "@/lib/auth/errors";

const POLL_MS = 4000;
const STOP_AFTER_MS = 15 * 60_000;
const COOLDOWN = 60;

interface VerifyPanelProps {
  email: string;
  onVerified: () => void | Promise<void>;
  onBack: () => void;
}

/** Waits for the email link to be opened, in this browser or any other, then carries on by itself */
export function VerifyPanel({ email, onVerified, onBack }: VerifyPanelProps) {
  const [checking, setChecking] = useState(false);
  const [wait, setWait] = useState(COOLDOWN);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    let running = false;
    const started = Date.now();

    async function check() {
      if (running || !live) return;
      running = true;
      try {
        if (await confirmVerified()) await onVerified();
      } catch {
        /* a failed check is retried on the next tick */
      } finally {
        running = false;
      }
    }

    const timer = window.setInterval(() => {
      if (Date.now() - started > STOP_AFTER_MS) window.clearInterval(timer);
      else void check();
    }, POLL_MS);
    const wake = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
    };
  }, [onVerified]);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function checkNow() {
    setChecking(true);
    setMessage(null);
    try {
      if (await confirmVerified()) await onVerified();
      else setMessage("Not verified yet. Open the link in the email first.");
    } catch {
      setMessage("Could not check. Try again.");
    } finally {
      setChecking(false);
    }
  }

  async function resend() {
    setMessage(null);
    try {
      await resendVerification();
      setWait(COOLDOWN);
      setMessage("Sent again. Check your spam folder too.");
    } catch (error) {
      setMessage(describeAuthError(error) || "Could not send it. Try again shortly.");
    }
  }

  return (
    <div>
      <h3 className="font-display text-2xl font-semibold tracking-tight">Check your email</h3>
      <p className="text-muted-foreground mt-2 text-sm">
        We sent a link to <span className="text-foreground font-medium break-all">{email}</span>.
        Open it, then come back here. This page continues by itself, and you can open the link
        on any device.
      </p>

      <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm">
        <li>Open the email from NONI.</li>
        <li>Tap the verify link.</li>
        <li>Return here to choose your handle.</li>
      </ol>

      {message ? (
        <p role="status" className="mt-4 text-sm font-medium">
          {message}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-solid"
          disabled={checking}
          onClick={() => void checkNow()}
        >
          {checking ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}I have verified
        </button>
        <button
          type="button"
          className="btn btn-line"
          disabled={wait > 0}
          onClick={() => void resend()}
        >
          {wait > 0 ? `Resend in ${wait}s` : "Resend email"}
        </button>
      </div>
      <button
        type="button"
        className="mt-3 min-h-11 text-sm underline underline-offset-4"
        onClick={onBack}
      >
        Use a different email
      </button>
    </div>
  );
}
