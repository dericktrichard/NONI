"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PendingSubmission } from "@/lib/data/image-submissions";

type Action = "approve" | "reject" | "block";

export function SubmissionItem({ item }: { item: PendingSubmission }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: Action) {
    if (action !== "approve" && note.trim().length < 3) {
      setError("Add a note explaining why.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/character-images/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: item.slug, uid: item.uid, action, note: note.trim() }),
      });
      if (response.ok) {
        router.refresh();
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Could not apply that action.");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border p-4">
      <p className="text-sm font-medium">
        <Link href={`/characters/${item.slug}`} className="hover:underline">
          {item.name}
        </Link>
        {item.handle ? (
          <>
            {" "}
            <span className="eyebrow">from</span>{" "}
            <Link href={`/u/${item.handle}`} className="hover:underline">
              @{item.handle}
            </Link>
          </>
        ) : null}
      </p>

      <div className="bg-muted relative mt-3 aspect-2/3 w-32 overflow-hidden border">
        <Image
          src={item.imageUrl}
          alt={`Suggested image of ${item.name}`}
          fill
          sizes="128px"
          className="object-cover"
        />
      </div>

      <p className="text-muted-foreground mt-3 text-sm break-words">
        Credit: {item.credit}.{" "}
        <a
          href={item.source}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="underline underline-offset-4"
        >
          Source
        </a>
      </p>
      {item.taken ? (
        <p className="eyebrow mt-2">This character already has an image</p>
      ) : null}

      <input
        className="bg-background mt-3 w-full border px-3 py-2 text-sm"
        placeholder="Note for the log (needed to reject)"
        maxLength={200}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />

      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-solid btn-sm"
          disabled={busy || item.taken}
          onClick={() => void act("approve")}
        >
          Approve
        </button>
        <button
          type="button"
          className="btn btn-line btn-sm"
          disabled={busy}
          onClick={() => void act("reject")}
        >
          Reject
        </button>
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          disabled={busy}
          onClick={() => void act("block")}
        >
          Reject and block uploads
        </button>
      </div>
    </div>
  );
}
