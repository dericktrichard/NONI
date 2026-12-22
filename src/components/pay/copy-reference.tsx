"use client";

import { useState } from "react";
import { shortReference } from "@/lib/pay/reference";

/** Shows the end of an order reference and copies the whole one. If copying is blocked, the whole reference is shown instead. */
export function CopyReference({ reference }: { reference: string }) {
  const [copied, setCopied] = useState(false);
  const [blocked, setBlocked] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setBlocked(true);
    }
  }

  if (blocked) return <span className="font-mono break-all">{reference}</span>;

  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono">Order ...{shortReference(reference)}</span>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Copy the full order reference"
        className="underline underline-offset-4"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
