"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IMAGE_REPORT_LABELS, type ImageReportReason } from "@/lib/characters/image-reports";
import type { ReportedCharacterImage } from "@/lib/data/character-image-reports";

const labels = IMAGE_REPORT_LABELS as Record<string, string>;

export function CharacterImageItem({ item }: { item: ReportedCharacterImage }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "remove" | "dismiss") {
    if (action === "remove" && note.trim().length < 3) {
      setError("Add a note explaining why.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/character-images/moderate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: item.slug, action, note: note.trim() }),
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
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm font-medium">
          <Link href={`/characters/${item.slug}`} className="hover:underline">
            {item.name}
          </Link>
          {item.copyright ? <span className="eyebrow ml-2">Copyright claim</span> : null}
        </p>
        <p className="eyebrow">
          {item.reports.length} report{item.reports.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="bg-muted relative mt-3 aspect-2/3 w-32 overflow-hidden border">
        <Image
          src={item.imageUrl}
          alt={`Image of ${item.name} under review`}
          fill
          sizes="128px"
          className="object-cover"
        />
      </div>

      <p className="text-muted-foreground mt-3 text-sm break-words">
        Credit: {item.credit ?? "none"}.{" "}
        {item.source ? (
          <a
            href={item.source}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline underline-offset-4"
          >
            Source
          </a>
        ) : (
          "No source link."
        )}
      </p>

      <ul className="mt-3 space-y-1 text-sm">
        {item.reports.map((report, index) => (
          <li key={index}>
            {labels[report.reason as ImageReportReason] ?? report.reason}
            {report.note ? <span className="text-muted-foreground">: {report.note}</span> : null}
          </li>
        ))}
      </ul>

      <input
        className="bg-background mt-3 w-full border px-3 py-2 text-sm"
        placeholder="Note for the log"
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
          disabled={busy}
          onClick={() => void act("remove")}
        >
          Remove image
        </button>
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          disabled={busy}
          onClick={() => void act("dismiss")}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
